FROM caddy:2-alpine
# Das Basis-Image setzt auf /usr/bin/caddy die Datei-Capability cap_net_bind_service. Mit
# cap_drop: [ALL] und no-new-privileges (compose.yml) verweigert der Kernel dann den Start
# ("exec /usr/bin/caddy: operation not permitted"). Kavi lauscht nur auf 8080 und braucht sie
# nicht: Die Kopie ohne erweiterte Attribute ersetzt das Original.
RUN cat /usr/bin/caddy > /usr/bin/caddy.plain \
 && chmod 0755 /usr/bin/caddy.plain \
 && mv -f /usr/bin/caddy.plain /usr/bin/caddy
COPY --chown=10001:10001 dist/ /srv/
COPY --chown=10001:10001 deploy/game.Caddyfile /etc/caddy/Caddyfile
USER 10001:10001
EXPOSE 8080
