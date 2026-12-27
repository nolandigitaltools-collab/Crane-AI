FROM node:22-slim
WORKDIR /srv
COPY package.json package-lock.json ./
RUN npm install
COPY . .
# Both values are baked in at build time
ARG API_URL=http://api:8000
ARG NEXT_PUBLIC_CONTACT_EMAIL=
ENV API_URL=$API_URL NEXT_PUBLIC_CONTACT_EMAIL=$NEXT_PUBLIC_CONTACT_EMAIL NEXT_TELEMETRY_DISABLED=1
RUN npm run build
USER node
CMD ["npm", "start"]
