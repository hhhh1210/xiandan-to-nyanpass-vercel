export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    // Vercel may parse JSON body automatically; keep both cases
    const bodyText =
      typeof req.body === "string" ? req.body : JSON.stringify(req.body);

    const output = convertToNyanpassNdjson(bodyText);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.status(200).send(output);
  } catch (e) {
    return res.status(400).json({ error: e?.message || "转换失败" });
  }
}

function convertToNyanpassNdjson(xiandanData) {
  let parsed;
  try {
    parsed = typeof xiandanData === "string" ? JSON.parse(xiandanData) : xiandanData;
  } catch (e) {
    throw new Error(`转换失败: JSON 解析失败: ${e.message}`);
  }

  if (!parsed?.forwards || !Array.isArray(parsed.forwards)) {
    throw new Error("无效的咸蛋面板JSON格式：缺少 forwards 数组");
  }

  const nyanpassForwards = parsed.forwards.map((item) => {
    const remoteIp = item.remoteIp || item.remoteHost;
    const remotePort = item.remotePort;

    if (!remoteIp || !remotePort) {
      throw new Error(`转换失败: 缺少 remoteIp/remoteHost 或 remotePort（id=${item?.id ?? "unknown"}）`);
    }

    const listenPort = item.internetPort ?? item.localPort;
    if (!listenPort) {
      throw new Error(`转换失败: 缺少 internetPort/localPort（id=${item?.id ?? "unknown"}）`);
    }

    return {
      dest: [`${remoteIp}:${remotePort}`],
      listen_port: listenPort,
      name: item.remark || `转发_${item.id ?? ""}`.trim() || "转发",
    };
  });

  return nyanpassForwards.map((o) => JSON.stringify(o)).join("\n");
}
