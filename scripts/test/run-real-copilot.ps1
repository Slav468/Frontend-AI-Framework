$env:FAIF_HOST_AGENT_COMMAND = 'copilot --allow-all-tools -p "{task}"'
node scripts/test/e2e-real-agent.js copilot
