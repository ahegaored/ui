FROM pgsty/silo:RELEASE.2026-12-16T00-00-00Z@sha256:e4c99e238f95c277084ff4ea3d1767cda5cd53739d1405d86f5bb6cfa5022d8f AS silo
FROM alpine:3.25
RUN apk upgrade --no-cache && apk add --no-cache ca-certificates curl
COPY --from=silo /usr/bin/silo /usr/bin/mcli /usr/bin/docker-entrypoint.sh /usr/bin/
COPY --from=silo /licenses /licenses
RUN ln -s mcli /usr/bin/mc && silo --version && mc --version
ENV HOME=/tmp MC_CONFIG_DIR=/tmp/.mc
EXPOSE 9000
ENTRYPOINT ["/usr/bin/docker-entrypoint.sh"]
CMD ["silo"]
