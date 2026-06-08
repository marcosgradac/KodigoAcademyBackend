import { app } from './app';
import { env } from './config/env';

app.listen(env.port, () => {
  console.log(`Servidor Kodigo Academy corriendo en http://localhost:${env.port}`);
});
