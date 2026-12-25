#!/usr/bin/env bash
# ساخت بدون Gradle و کتابخانه جانبی: aapt2، javac، d8 و zipalign. خروجی امضا نشده است.
set -euo pipefail
CODE=$(cat VERSION); SDK=${ANDROID_HOME:?}; BT=$(ls -d "$SDK"/build-tools/3[4-9]* | sort -V | tail -1)
JAR=$SDK/platforms/android-35/android.jar
rm -rf out; mkdir -p out/classes out/test out/assets; cp -r www out/assets/www

javac --release 17 -encoding UTF-8 -d out/test src/ir/sabokbar/app/BankSms.java tests/Dump.java
java -cp out/test ir.sabokbar.app.Dump tests/sms.txt > out/java.txt
node tests/dump.js tests/sms.txt > out/js.txt
diff out/js.txt out/java.txt && echo "SMS parsers agree"; cat out/java.txt

"$BT/aapt2" compile --dir res -o out/res.zip
"$BT/aapt2" link -o out/base.apk -I "$JAR" --manifest AndroidManifest.xml --java out/gen -A out/assets --min-sdk-version 26 --target-sdk-version 35 --version-code "$CODE" --version-name "1.$CODE" out/res.zip
javac --release 17 -encoding UTF-8 -Xlint:-options -cp "$JAR" -d out/classes $(find src out/gen -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output out $(find out/classes -name '*.class')
(cd out && zip -q base.apk classes.dex)
"$BT/zipalign" -f -p 4 out/base.apk out/unsigned.apk
ls -l out/unsigned.apk
