#!/bin/sh
# usage: bytepath-run <language> <time-limit-seconds>
# stdin: "<source byte length>\n<source><program stdin>"
# Exits 120 on a compile error, otherwise with the program's own status.
lang=$1
limit=$2
cd /work || exit 125
read -r size
head -c "$size" > source
cat > input

compile() {
  "$@" > compile.log 2>&1 || { head -c 16000 compile.log >&2; exit 120; }
}

case $lang in
  python)
    mv source solution.py
    compile python3 -c 'compile(open("solution.py").read(), "solution.py", "exec")'
    set -- python3 solution.py ;;
  javascript)
    mv source solution.js
    compile node --check solution.js
    set -- node --stack-size=3900 solution.js ;;
  cpp)
    mv source solution.cpp
    compile g++ -std=c++17 -O2 -o solution solution.cpp
    set -- ./solution ;;
  java)
    mv source Main.java
    compile javac -J-Xmx256m -J-XX:TieredStopAtLevel=1 Main.java
    set -- java -Xmx200m -Xss32m -XX:+UseSerialGC Main ;;
  *) exit 125 ;;
esac

# Usage goes to stderr's last line: elapsed, user and system seconds, max RSS in KB.
/usr/bin/time -o usage -f '%e %U %S %M' timeout -s KILL "$limit" "$@" < input
code=$?
printf '\n@@usage %s\n' "$(tail -n 1 usage)" >&2
exit "$code"
