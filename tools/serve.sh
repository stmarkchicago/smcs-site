#!/usr/bin/env bash
# Restart the production server on port 3000 (used by the check scripts and Playwright).
LOG="${TMPDIR:-/tmp}/stmark-server.log"
for pid in $(netstat -ano 2>/dev/null | grep -E "TCP\s+(0\.0\.0\.0|\[::\]):3000\s" | awk '{print $5}' | sort -u); do taskkill //PID "$pid" //F >/dev/null 2>&1; done
sleep 1
(PORT=3000 npm run start > "$LOG" 2>&1 &)
for i in $(seq 1 40); do curl -s -m 2 -o /dev/null http://127.0.0.1:3000/robots.txt && break; sleep 0.5; done
echo "server log: $LOG"
