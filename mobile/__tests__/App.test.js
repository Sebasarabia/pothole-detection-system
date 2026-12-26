import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { Gyroscope } from 'expo-sensors';
import App from '../App';
import { setApiBase, setAuthToken } from '../src/lib/apiClient';
import { loadToken, saveToken } from '../src/lib/authStore';

let requests;
let server;

beforeEach(async () => {
  requests = [];
  server = {
    'GET /health': [200, { status: 'ok' }],
    'GET /me': [200, { user: { id: 1, email: 'ana@example.com', name: 'Ana' } }],
    'GET /events': [200, { items: [] }],
    'POST /logout': [200, { ok: true }],
    'POST /events': [201, { id: 7, type: 'auto', lat: 1, lon: 2, ts: 3 }],
  };
  global.fetch = jest.fn(async (url, { method, body, headers }) => {
    const path = new URL(url).pathname.replace('/api', '');
    requests.push({ key: `${method} ${path}`, body: body && JSON.parse(body), headers });
    const [status, json] = server[`${method} ${path}`];
    return { ok: status < 400, status, json: async () => json };
  });
  setAuthToken(null);
  await saveToken('secret-token');
});

const press = (element) => act(async () => fireEvent.press(element));
const sent = (key) => requests.filter((r) => r.key === key);

test('ends the session on the server and on the phone', async () => {
  await render(<App />);
  await press(await screen.findByText('Cerrar sesión', { includeHiddenElements: true }));
  await screen.findByLabelText('Contraseña');
  expect(sent('POST /logout')[0].headers.Authorization).toBe('Bearer secret-token');
  expect(await loadToken()).toBeNull();
});

test('an expired session goes back to the login', async () => {
  server['GET /me'] = [401, { code: 'unauthorized' }];
  await render(<App />);
  await screen.findByLabelText('Contraseña');
  expect(await loadToken()).toBeNull();
});

test('a session is never sent to another server', async () => {
  server['GET /health'] = [503, {}];
  await render(<App />);
  await fireEvent.changeText(
    await screen.findByLabelText('Dirección del servidor'),
    'http://other.example',
  );
  server['GET /health'] = [200, { status: 'ok' }];
  await press(screen.getByText('Reintentar'));
  await screen.findByLabelText('Contraseña');
  expect(requests.some((r) => r.headers.Authorization)).toBe(false);
  setApiBase('http://localhost:8080');
});

test('a server failure keeps the saved session', async () => {
  server['GET /health'] = [503, { status: 'error' }];
  await render(<App />);
  await screen.findByText('Reintentar');
  expect(await loadToken()).toBe('secret-token');
});

test('uses the position of the bump and keeps the report form while driving', async () => {
  let move;
  let turn;
  Location.watchPositionAsync.mockImplementation(async (_, listener) => {
    move = listener;
    return { remove: jest.fn() };
  });
  Gyroscope.addListener.mockImplementation((listener) => {
    turn = listener;
    return { remove: jest.fn() };
  });
  await render(<App />);
  await press(await screen.findByText('Reportar'));
  await press(screen.getByText('Severa'));
  await press(screen.getByText('Ajustes'));
  await press(screen.getByText('Iniciar'));
  await waitFor(() => expect(turn).toBeDefined());

  const drive = (longitude, timestamp) =>
    act(async () => move({ coords: { latitude: -17.78, longitude, speed: 12 }, timestamp }));
  await drive(-63.1, Date.now() - 1000);
  await drive(-63.2, Date.now());
  await act(async () => {
    turn({ x: 0, y: 0, z: 0, timestamp: 1 });
    turn({ x: 9, y: 0, z: 0, timestamp: 1.05 });
  });

  await waitFor(() => expect(sent('POST /events')).toHaveLength(1));
  expect(sent('POST /events')[0].body).toMatchObject({ lat: -17.78, lon: -63.2, type: 'auto' });
  await press(screen.getByText('Reportar'));
  expect(screen.getByRole('radio', { name: 'Severa' })).toBeChecked();
});
