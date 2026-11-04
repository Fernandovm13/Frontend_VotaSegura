# VotaSegura — Frontend

> **© 2026 Fernando Vélez Méndez. Todos los derechos reservados.**  
> Este proyecto se comparte públicamente con fines de portafolio y referencia académica. El código fuente puede ser consultado y estudiado libremente, pero queda prohibido su uso comercial, redistribución o presentación como obra propia sin autorización expresa del autor.

---

## ¿Qué es VotaSegura?

VotaSegura es una plataforma web de votaciones internas **seguras, anónimas e incorruptibles**, diseñada para grupos de personas que necesitan tomar decisiones de forma democrática y confiable, ya sea desde un celular, tablet o computadora.

## Tecnologías Utilizadas

| Tecnología | Versión | Uso |
|:---|:---|:---|
| **Next.js** | 16.3.6 | Framework React con App Router y Turbopack |
| **React** | 19.2.8 | Biblioteca de interfaz de usuario |
| **TypeScript** | 5.x | Tipado estático |
| **Tailwind CSS** | 4.x | Estilos responsive mobile-first |
| **WebAuthn / FIDO2** | Nativo | Autenticación biométrica (huella / Face ID) |
| **PWA** | Nativo | Instalable en cualquier dispositivo sin App Store |
| **Lucide React** | 1.48.0 | Iconografía |
| **Canvas Confetti** | 1.9.4 | Animaciones de celebración al votar |
| **Cloudflare Tunnel** | — | Exposición segura del servidor local a internet |

## Características Principales

- 🔐 **Autenticación con biometría** (huella digital o Face ID vía WebAuthn)
- 🗳️ **Votación 100% anónima**: el sistema no guarda ninguna relación entre el votante y el candidato elegido
- 📱 **PWA Mobile-First**: funciona como app nativa en Android e iOS sin instalar nada
- ⏱️ **Contador regresivo en tiempo real** en elecciones activas
- 📶 **Modo offline**: pantalla amigable sin conexión vía Service Worker
- 🛡️ **Rate Limiting**: protección contra ataques de fuerza bruta
- 📧 **Comprobante de voto por correo** con código de recibo único
- 👥 **Sistema de grupos**: crea o únete a grupos con código de acceso
- 🏆 **Resultados en tiempo real** con detección automática de ganador o empate

## Estructura del Proyecto

```
src/
├── app/                  # App Router de Next.js (layout, páginas)
├── components/
│   ├── admin/            # Vistas de administrador (crear grupo, elección, panel)
│   └── views/            # Vistas de usuario votante
├── context/              # AppContext — estado global de la app
├── services/             # Clientes API y servicio biométrico
├── types/                # Tipos TypeScript globales
└── utils/                # Sanitización de inputs
public/
├── manifest.json         # Manifiesto PWA
├── sw.js                 # Service Worker (modo offline)
├── offline.html          # Pantalla sin conexión
└── icon-*.png            # Iconos de la app
```

## Configuración Local

1. Clona el repositorio
2. Instala dependencias:
   ```bash
   npm install
   ```
3. Crea el archivo `.env.local` a partir del ejemplo:
   ```bash
   cp .env.local.example .env.local
   ```
4. Edita `.env.local` con la URL de tu backend:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
   ```
5. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```
6. Abre [http://localhost:3000](http://localhost:3000)

## Exposición a Internet y Acceso Móvil (Cloudflare Tunnel)

Para que cualquier persona pueda entrar a la aplicación desde su teléfono móvil (Android o iPhone), tablet u otra red sin estar conectado al mismo Wi-Fi local, se utiliza **Cloudflare Tunnel**.

### ¿Cómo funciona la arquitectura del túnel?
1. El backend (Spring Boot en el puerto 8080) y el frontend (Next.js en el puerto 3000) corren localmente en tu equipo.
2. Cloudflare crea un canal cifrado hacia su red global y te entrega URLs seguras con **HTTPS obligatorio**, lo cual es un requisito estricto para que la **API WebAuthn (biometría / huella)** funcione en dispositivos móviles.

### Iniciar el túnel del Frontend

En una terminal independiente, ejecuta:

```bash
npx cloudflared tunnel --protocol http2 --url http://localhost:3000
```

Obtendrás una salida similar a esta:

```
+--------------------------------------------------------------------------------------------+
|  Your quick Tunnel has been created! Visit it at (it may take some time to be reachable):  |
|  https://nombre-aleatorio-front.trycloudflare.com                                          |
+--------------------------------------------------------------------------------------------+
```

### Pasos para probar en un celular o compartir:
1. Abre la URL generada (`https://nombre-aleatorio-front.trycloudflare.com`) directamente en el navegador del teléfono.
2. **Instalación como App (PWA):**
   - En Android (Chrome): Presiona en el menú de 3 puntos y selecciona **"Agregar a la pantalla principal"** o **"Instalar aplicación"**.
   - En iPhone (Safari): Presiona el botón de compartir y selecciona **"Agregar al inicio"**.
3. La aplicación se abrirá en pantalla completa (`standalone`), sin barras de navegador, comportándose con la fluidez y aspecto de una app móvil nativa.

> 💡 **Nota:** Recuerda que tanto el backend local, el frontend local y ambos túneles de Cloudflare deben permanecer en ejecución simultáneamente para que la app responda en tiempo real desde internet.

---

## Autor

**Fernando Vélez Méndez**  
Desarrollador Full Stack  
© 2026 — Todos los derechos reservados.

> *"VotaSegura nació de la necesidad de tener una herramienta de votación democrática, accesible desde cualquier dispositivo, que garantice el secreto del voto de manera técnica y estructural, no solo por promesa."*
