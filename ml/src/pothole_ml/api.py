"""Internal HTTP API. Only the PHP backend should be able to reach it."""

from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from dataclasses import asdict
from io import BytesIO
from typing import Annotated

from fastapi import FastAPI, File, HTTPException, Request, Response, UploadFile
from fastapi.responses import JSONResponse

from .classifier import classify, load_centroid
from .embedding import Embedder, InvalidPhotoError, load_embedder, read_photo

MAX_BYTES = 5 * 1024 * 1024


def create_app(embedder_factory: Callable[[], Embedder] = load_embedder) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        # A missing model must stop the start-up instead of failing on every request.
        app.state.embed = embedder_factory()
        app.state.centroid = load_centroid()
        yield

    app = FastAPI(title="Pothole photo checker", lifespan=lifespan, docs_url=None, redoc_url=None)

    @app.middleware("http")
    async def limit_size(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        # Checked before the upload is read. The web server enforces the announced length.
        if request.method == "POST":
            length = request.headers.get("content-length", "")
            # With Transfer-Encoding the announced length would be ignored.
            if not length.isdecimal() or "transfer-encoding" in request.headers:
                return JSONResponse({"detail": "length required"}, 411)
            if int(length) > MAX_BYTES + 10_000:  # room for the multipart headers
                return JSONResponse({"detail": "photo is too large"}, 413)
        return await call_next(request)

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    # Plain "def": FastAPI runs it in a thread, so a slow photo does not block the others.
    @app.post("/predict")
    def predict(request: Request, file: Annotated[UploadFile, File()]) -> dict[str, bool | float]:
        data = file.file.read(MAX_BYTES + 1)
        if len(data) > MAX_BYTES:
            raise HTTPException(413, "photo is too large")
        try:
            photo = read_photo(BytesIO(data))
        except InvalidPhotoError as error:
            raise HTTPException(400, str(error)) from error
        embedding = request.app.state.embed(photo[None])[0]
        return asdict(classify(embedding, request.app.state.centroid))

    return app


app = create_app()
