#!/usr/bin/env python3
"""把 index.html 引用的所有 <script src="..."> 内嵌，输出单文件 dist/天工问剑_Demo.html。

用法（在仓库根目录执行）：
    python3 tools/build_single.py
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    src = os.path.join(ROOT, "index.html")
    html = open(src, encoding="utf-8").read()

    def inline(m):
        path = m.group(1)
        code = open(os.path.join(ROOT, path), encoding="utf-8").read()
        code = code.replace("</script", "<\\/script")
        return "<script>/* %s */\n%s\n</script>" % (path, code)

    out = re.sub(r'<script src="([^"]+)"></script>', inline, html)
    left = re.findall(r'<script src="[^"]+"', out)
    if left:
        sys.exit("仍有未内嵌的脚本：%s" % left)

    dist = os.path.join(ROOT, "dist")
    os.makedirs(dist, exist_ok=True)
    dst = os.path.join(dist, "天工问剑_Demo.html")
    open(dst, "w", encoding="utf-8").write(out)
    print("已生成 %s（%.1f KB）" % (dst, len(out.encode("utf-8")) / 1024))


if __name__ == "__main__":
    main()
