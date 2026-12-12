#!/usr/bin/env bash
set -euo pipefail

mkdir -p .deploy/{jdk,maven,jetty,base/webapps}

curl -fsSL 'https://api.adoptium.net/v3/binary/latest/17/ga/linux/x64/jdk/hotspot/normal/eclipse' \
  | tar -xz --strip-components=1 -C .deploy/jdk

curl -fsSL 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.11/apache-maven-3.9.11-bin.tar.gz' \
  | tar -xz --strip-components=1 -C .deploy/maven

curl -fsSL 'https://repo.maven.apache.org/maven2/org/eclipse/jetty/jetty-home/12.0.41/jetty-home-12.0.41.tar.gz' \
  | tar -xz --strip-components=1 -C .deploy/jetty

export JAVA_HOME="$PWD/.deploy/jdk"
export PATH="$JAVA_HOME/bin:$PATH"

.deploy/maven/bin/mvn -B clean package
cp target/ROOT.war .deploy/base/webapps/

cd .deploy/base
"$JAVA_HOME/bin/java" -jar ../jetty/start.jar --add-modules=http,ee10-deploy,ee10-annotations
