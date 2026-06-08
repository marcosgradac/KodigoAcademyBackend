"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const env_1 = require("./config/env");
app_1.app.listen(env_1.env.port, () => {
    console.log(`Servidor Kodigo Academy corriendo en http://localhost:${env_1.env.port}`);
});
