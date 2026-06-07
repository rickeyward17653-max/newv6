#!/usr/bin/env bash
set -e
node --check backend/src/server.js
bash -n install.sh
bash -n scripts/*
