FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202
RUN npm install --global --ignore-scripts --no-audit --no-fund @openai/codex@0.177.4 && codex --version && npm cache clean --force
RUN mkdir -p /etc/ssl/certs && node -e "require('fs').writeFileSync('/etc/ssl/certs/ca-certificates.crt',require('tls').rootCertificates.join('\\n'))"
USER node
WORKDIR /home/node/service
ENV CODEX_HOME=/home/node/.codex
EXPOSE 8080
COPY --chmod=0444 server.mjs context.md *.ts ./
CMD ["node","server.mjs"]
