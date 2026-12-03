#!/bin/bash
# Re-reads the session proxy port each run (it changes when the worker restarts).
PORT=$(echo "$JAVA_TOOL_OPTIONS" | grep -o "proxyPort=[0-9]*" | cut -d= -f2)
sed -i -E "s/(proxyPort=)[0-9]+/\1$PORT/" ~/.gradle/gradle.properties
cd /home/user/TUTEUR-IA-THE-PRIMER/android && ./gradlew --stop >/dev/null 2>&1
export ANDROID_HOME=/opt/android-sdk NODE_ENV=production EXPO_OFFLINE=1
for i in 1 2 3 4; do
  ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a > /tmp/claude-0/gradle.log 2>&1 && { echo "BUILD OK (attempt $i)"; exit 0; }
  if grep -q "429\|Too Many Requests\|Connection reset\|timed out" /tmp/claude-0/gradle.log; then echo "attempt $i: transient, retrying"; sleep $((40*i)); else echo "attempt $i: other failure"; exit 1; fi
done; exit 1
