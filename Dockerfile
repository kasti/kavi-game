FROM caddy:2-alpine
COPY --chown=10001:10001 dist/ /srv/
COPY --chown=10001:10001 deploy/game.Caddyfile /etc/caddy/Caddyfile
USER 10001:10001
EXPOSE 8080
