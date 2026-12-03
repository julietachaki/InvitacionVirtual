import 'dotenv/config';
import app from './app.js';
import { checkConnection } from './db.js';

const PORT = process.env.PORT || 3001;

try {
  await checkConnection();
  console.log('[db] Conexión a PostgreSQL OK');
} catch (err) {
  console.error('[db]', err.message);
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`[server] API escuchando en http://localhost:${PORT}/api`);
});
