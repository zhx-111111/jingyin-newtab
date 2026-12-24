#!/usr/bin/env bash
#
# 在 Linux 上用 Edge 企业策略把鲸饮新标签页「强制安装」为受信任的持久扩展。
#
# 作用：
#   - 扩展由策略渠道（EXTERNAL_POLICY_DOWNLOAD）安装，ID 固定为
#     bknjmnhdkmnemolnbnhficjbmlenlaln，重启浏览器后仍保留；
#   - 策略安装属于受信任来源，不会被 Edge 的「保护浏览器设置 / 旁加载扩展」
#     机制以 DISABLE_EXTERNAL_EXTENSION 为由停用；
#   - Edge 自己按商店更新地址拉取商店包，无需本地 CRX。
#
# 适用：本云主机 Linux 沙箱。普通用户在自己电脑上直接从 Edge 外接程序商店安装即可，
#       不需要走策略。
#
set -euo pipefail

POLICY_DIR="/etc/opt/edge/policies/managed"
POLICY_FILE="$POLICY_DIR/extension_install.json"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

sudo mkdir -p "$POLICY_DIR"
sudo cp "$HERE/edge-managed-policy.json" "$POLICY_FILE"
sudo chmod 644 "$POLICY_FILE"

echo "已写入策略：$POLICY_FILE"
echo "重启 Edge 后扩展会由策略自动安装并保持启用。"
echo "查看生效状态：打开 edge://policy 确认 ExtensionInstallForcelist；"
echo "打开 edge://extensions-internals 查看该扩展 location=EXTERNAL_POLICY_DOWNLOAD、registry_status=ENABLED。"
