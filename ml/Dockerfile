FROM ghcr.io/astral-sh/uv:0.14-python3.13-trixie-slim@sha256:c6596cb2d83b5631eadfed47fc0e764ff04410627982464a773739d93a8a23a6 AS build
WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy
COPY pyproject.toml uv.lock README.md ./
RUN uv sync --locked --no-dev --no-install-project
COPY src ./src
RUN uv sync --locked --no-dev --no-editable
# Downloads the weights and checks their SHA-256, so the container needs no internet later.
RUN cp "$(.venv/bin/python -c 'from pothole_ml.embedding import weights_path; print(weights_path())' | tail -1)" weights.h5

FROM python:3.13-slim-trixie@sha256:8ecf205d1da0963036b80808e1d91b2a92c6eb305ecf9e663b5b4934e33d0f1f
WORKDIR /app
ENV KERAS_HOME=/tmp/keras POTHOLE_ML_WEIGHTS=/app/weights.h5 TF_CPP_MIN_LOG_LEVEL=2
COPY --from=build /app/.venv ./.venv
COPY --from=build /app/weights.h5 ./
USER nobody
EXPOSE 8000
HEALTHCHECK --start-period=60s CMD [".venv/bin/python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3)"]
CMD [".venv/bin/python", "-m", "uvicorn", "pothole_ml.api:app", "--host", "0.0.0.0", "--port", "8000"]
