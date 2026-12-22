# Toolchains for the local execution backend (EXECUTOR=docker).
# Containers from this image run with no network, a read-only root, no
# capabilities and hard CPU / memory / pid limits. See server/execution/docker.ts.
FROM debian:trixie-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      python3 g++ openjdk-21-jdk-headless nodejs time \
 && rm -rf /var/lib/apt/lists/*
COPY run.sh /usr/local/bin/bytepath-run
RUN chmod 755 /usr/local/bin/bytepath-run
USER 65534:65534
WORKDIR /work
