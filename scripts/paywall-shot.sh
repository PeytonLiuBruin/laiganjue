#!/bin/bash
# 在 iOS 模拟器里跑 AppUITests，自动截付费卡与皮肤单买卡（价格来自 Products.storekit 的本地化字符串）。
# 用法：bash scripts/paywall-shot.sh            默认 iPhone 17 与 iPhone 18 Pro Max 两台模拟器
#       SIMS="iPhone Air" bash scripts/paywall-shot.sh
# 截图输出到 docs/claude-plan/screenshots/ios-<机型>-<paywall|skin-offer>.png。
# 不连 App Store、不需要沙盒账号或开发者账号（模拟器构建本地签名）。
set -euo pipefail
cd "$(dirname "$0")/.."

SIMS=${SIMS:-"iPhone 17|iPhone 18 Pro Max"}
OUT_DIR=docs/claude-plan/screenshots
DD=${DD:-$HOME/Library/Caches/lgj-uitest-dd}   # 编译缓存，第二次起只需 1 到 2 分钟
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

# 首次完整编译加模拟器要几个 GB，磁盘快满时 xcodebuild 失败后还会收集模拟器诊断继续写盘
FREE_GB=$(df -g "$HOME" | awk 'NR==2 {print $4}')
if [ "${FREE_GB:-0}" -lt 6 ]; then echo "磁盘只剩 ${FREE_GB}GB，至少要 6GB，先清理再跑" >&2; exit 1; fi

npm run --silent app:sync >/dev/null
mkdir -p "$OUT_DIR"

# Xcode 开着这个工程时，xcodebuild 会卡在 NSFileCoordinator 上一直等（CPU 为 0）。
# 默认把 ios/ 同步到缓存目录里的镜像再编译，node_modules 用软链接，镜像路径固定以复用编译缓存。
# MIRROR=0 时直接用项目里的工程。
PROJ=ios/App/App.xcodeproj
if [ "${MIRROR:-1}" != 0 ]; then
  SRC_MIRROR=${SRC_MIRROR:-$HOME/Library/Caches/lgj-uitest-src}
  mkdir -p "$SRC_MIRROR"
  rsync -a --delete --exclude 'xcuserdata' ios/ "$SRC_MIRROR/ios/"
  ln -sfn "$PWD/node_modules" "$SRC_MIRROR/node_modules"
  # 在 git worktree 里 node_modules 常是软链接，cap sync 会按真实路径写出 ../../../../laiganjue/node_modules，
  # 搬进镜像后相对路径就指错了。镜像里把 Swift 包路径统一改成 node_modules 的绝对真实路径（项目里的文件不动）。
  NM_REAL=$(cd node_modules && pwd -P)
  sed -i '' -E "s#path: \"[^\"]*node_modules/#path: \"$NM_REAL/#" "$SRC_MIRROR/ios/App/CapApp-SPM/Package.swift"
  PROJ="$SRC_MIRROR/ios/App/App.xcodeproj"
fi

IFS='|' read -r -a DEVICES <<< "$SIMS"
for DEV in "${DEVICES[@]}"; do
  SLUG=$(echo "$DEV" | tr 'A-Z ' 'a-z-')
  RES="$WORK/$SLUG.xcresult"
  echo "▶ $DEV"
  # 模拟器加 xcodebuild 很吃 CPU，Mac 已经很忙时再开会把整机拖垮（第 66 轮负载升到 150 后中断）。
  # 1 分钟负载高于 MAX_LOAD（默认 8）就跳过这台，MAX_LOAD=0 不检查。
  LOAD1=$(sysctl -n vm.loadavg 2>/dev/null | awk '{print int($2)}')
  if [ "${MAX_LOAD:-8}" != 0 ] && [ "${LOAD1:-0}" -gt "${MAX_LOAD:-8}" ]; then
    echo "  跳过：1 分钟负载 $LOAD1 高于 ${MAX_LOAD:-8}" >&2; SKIPPED=1; continue
  fi
  # 先卸载 App，让「深链排在首次引导后面」这一项跑在全新安装上（FRESH=0 跳过）
  if [ "${FRESH:-1}" != 0 ]; then
    # 负载很高时 simctl 可能一直不返回（第 36 轮卡了 11 分钟），各给 120 秒，超时就带着旧安装继续
    perl -e 'alarm 120; exec @ARGV' xcrun simctl boot "$DEV" >/dev/null 2>&1 || true
    perl -e 'alarm 120; exec @ARGV' xcrun simctl uninstall "$DEV" "${BUNDLE_ID:-io.github.peytonliubruin.laiganjue}" >/dev/null 2>&1 || true
  fi
  xcodebuild test -quiet \
    -project "$PROJ" -scheme App \
    -destination "platform=iOS Simulator,name=$DEV" \
    -only-testing:${ONLY:-AppUITests} \
    -resultBundlePath "$RES" \
    -collect-test-diagnostics never \
    -derivedDataPath "$DD" > "$WORK/$SLUG.log" 2>&1 || true
  # 失败原因（断言消息）从结果包里读，xcodebuild 的 -quiet 输出不含这些
  xcrun xcresulttool get test-results tests --path "$RES" 2>/dev/null | python3 -c '
import json, sys
def walk(n, d=0):
    r = n.get("result", "")
    if n.get("nodeType") in ("Test Case", "Failure Message"):
        print("  " + "  " * d + ("✓ " if r == "Passed" else "✗ " if r == "Failed" else "") + n.get("name", ""))
    for c in n.get("children", []): walk(c, d + (n.get("nodeType") == "Test Case"))
for n in json.load(sys.stdin).get("testNodes", []): walk(n)
' || tail -20 "$WORK/$SLUG.log"
  mkdir -p "$WORK/$SLUG"
  xcrun xcresulttool export attachments --path "$RES" --output-path "$WORK/$SLUG" >/dev/null
  # manifest.json 里每个附件有 suggestedHumanReadableName（以测试里 XCTAttachment.name 开头）
  python3 - "$WORK/$SLUG" "$OUT_DIR" "$SLUG" <<'PY'
import json, os, re, shutil, sys
src, out, slug = sys.argv[1:4]
n = 0
for test in json.load(open(os.path.join(src, 'manifest.json'))):
    for a in test.get('attachments', []):
        name = a.get('suggestedHumanReadableName', '')
        key = re.split(r'_\d|\.', name)[0]
        if key in ('paywall', 'skin-offer', 'purchase-pro', 'restore-pro', 'restore-none', 'skin-bought', 'onboard-first', 'onboard-then-paywall'):
            shutil.copy(os.path.join(src, a['exportedFileName']), os.path.join(out, f'ios-{slug}-{key}.png'))
            n += 1
        elif key.endswith('-debug') or key.endswith('-tree'):  # 失败时的现场，放到临时目录方便排查
            os.makedirs('/tmp/lgj-uitest-debug', exist_ok=True)
            shutil.copy(os.path.join(src, a['exportedFileName']), os.path.join('/tmp/lgj-uitest-debug', name))
print(f'  导出 {n} 张截图')
if n == 0: sys.exit('  没有截图，测试失败了')
PY
  # 跑完关掉这台模拟器，免得下一台开起来时两台一起占 CPU（KEEP_SIM=1 保留）
  [ "${KEEP_SIM:-0}" = 1 ] || perl -e 'alarm 60; exec @ARGV' xcrun simctl shutdown "$DEV" >/dev/null 2>&1 || true
done
# 有机型因负载高被跳过时以 2 退出，调用方能分清「没跑」和「跑了且通过」
[ "${SKIPPED:-0}" = 1 ] && exit 2
exit 0
