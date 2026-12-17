import json, os, re, sys, urllib.request

# Interim warehouse access through the Supabase MCP login; replaced by the mart pipeline.
AUTH = os.environ.get("SUPABASE_MCP_AUTH", os.path.expanduser("~/.cursor/projects/Users-raianrith-Desktop-Cursor-WGI-Project-Skeletor/mcp-auth.json"))
URL = "https://mcp.supabase.com/mcp"


def post(body, token, sid=None):
    req = urllib.request.Request(URL, data=json.dumps(body).encode(), method="POST")
    req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Content-Type", "application/json")
    req.add_header("Accept", "application/json, text/event-stream")
    req.add_header("User-Agent", "Cursor/3.32.24 MCP-Client")
    if sid:
        req.add_header("Mcp-Session-Id", sid)
    with urllib.request.urlopen(req, timeout=180) as resp:
        return resp.headers.get("Mcp-Session-Id"), resp.read().decode()


def session(token):
    sid, _ = post({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-03-26", "capabilities": {}, "clientInfo": {"name": "cursor", "version": "1"}}}, token)
    post({"jsonrpc": "2.0", "method": "notifications/initialized"}, token, sid)
    return sid


def run(sql):
    token = json.load(open(AUTH))["supabase-airbyte"]["tokens"]["access_token"]
    sid = session(token)
    _, raw = post({"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "execute_sql", "arguments": {"project_id": "pqurlrdspqoipafjozko", "query": sql}}}, token, sid)
    if raw.startswith("event:") or raw.startswith("data:"):
        raw = "\n".join(line[5:] for line in raw.splitlines() if line.startswith("data:"))
    outer = json.loads(raw)
    text = outer["result"]["content"][0]["text"]
    try:
        inner = json.loads(text)
        text = inner.get("result", text) if isinstance(inner, dict) else text
    except Exception:
        pass
    match = re.search(r"<untrusted-data-[^>]+>\s*(.*?)\s*</untrusted-data", text, re.S)
    if not match:
        raise SystemExit(text[:2000])
    body = match.group(1)
    start = body.find("[")
    end = body.rfind("]")
    return json.loads(body[start:end + 1])


if __name__ == "__main__":
    print(json.dumps(run(sys.stdin.read()), indent=1, default=str))
