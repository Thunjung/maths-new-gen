#!/bin/zsh
# ใส่เลขรุ่นใหม่ท้ายลิงก์ไฟล์ .css และ .js เพื่อให้เบราว์เซอร์โหลดไฟล์ล่าสุดทุกครั้งที่แก้เว็บ (รันหลังแก้ไฟล์ .css หรือ .js)
cd "$(dirname "$0")" || exit 1
v=$(date +%Y%m%d%H%M%S)
for f in index.html live.html teach.html lessons/*-practice.html lessons/[1-3]-[1-8].html lessons/4-statistics.html; do
  perl -pi -e 's{((?:<link rel="stylesheet" href|<script (?:defer )?src)="(?!(?:\.\./)?vendor/|https?:)[^"?]+\.(?:css|js))(?:\?v=\d+)?"}{$1?v='$v'"}g' "$f"
done
echo "เลขรุ่น $v"
