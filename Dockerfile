FROM oven/bun:1.4.4-alpine
WORKDIR /app
COPY host/server.js host/card.jpg plus-one.html ./
USER bun
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
CMD ["bun", "server.js"]
