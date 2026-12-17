FROM node:24-slim
WORKDIR /srv
COPY package.json .
COPY src src
COPY data data
RUN mkdir reports && chown node reports
ENV PORT=8080
USER node
CMD ["node", "src/main.ts"]
