# Quick Install

```bash
export REPO_URL="https://github.com/rickeyward17653-max/ddd.git"; export RAW_INSTALL_URL="https://raw.githubusercontent.com/rickeyward17653-max/ddd/main/install.sh"; apt-get update -y && apt-get install -y curl ca-certificates git sudo && rm -f /tmp/multi-panel-install.sh && curl -fsSL "$RAW_INSTALL_URL" -o /tmp/multi-panel-install.sh && chmod +x /tmp/multi-panel-install.sh && bash /tmp/multi-panel-install.sh
```

Status:

```bash
multi-panel-status
```

Update:

```bash
sudo REPO_URL="https://github.com/rickeyward17653-max/ddd.git" multi-panel-update
```
