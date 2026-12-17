// Clash Mi / Mihomo JS override: use JP/SG nodes as entry, US nodes as exit.
// It clones US nodes and adds dialer-proxy pointing to a JP/SG entry group.
function main(config) {
  if (!config || !Array.isArray(config.proxies)) return config;

  const ENTRY_GROUP = "链式入口-日新";
  const CHAIN_GROUP = "美国链式出口";
  const SUFFIX = "｜链式";

  const infoPattern = /剩余|流量|到期|官网|订阅|更新时间|套餐|重置/;
  const entryPattern = /日本|东京|大阪|新加坡|狮城|Japan|Tokyo|Osaka|Singapore|(^|[^A-Za-z])(JP|SG)([^A-Za-z]|$)/i;
  const usPattern = /美国|洛杉矶|纽约|西雅图|芝加哥|达拉斯|圣何塞|旧金山|USLA|USA|United States|Los Angeles|New York|Seattle|Chicago|Dallas|San Jose|San Francisco|(^|[^A-Za-z])US([^A-Za-z]|$)/i;

  const originalProxies = config.proxies.filter(
    (p) => p && typeof p.name === "string" && !p.name.endsWith(SUFFIX)
  );

  const entryNodes = originalProxies.filter(
    (p) => entryPattern.test(p.name) && !infoPattern.test(p.name)
  );
  const usNodes = originalProxies.filter(
    (p) => usPattern.test(p.name) && !infoPattern.test(p.name)
  );

  if (entryNodes.length === 0 || usNodes.length === 0) return config;

  const udpTypes = new Set(["hysteria", "hysteria2", "tuic", "wireguard"]);
  const sortedUsNodes = [...usNodes].sort((a, b) => {
    const aUdp = udpTypes.has(String(a.type || "").toLowerCase()) ? 1 : 0;
    const bUdp = udpTypes.has(String(b.type || "").toLowerCase()) ? 1 : 0;
    return aUdp - bUdp;
  });

  const chainNodes = sortedUsNodes.map((p) => {
    const clone = JSON.parse(JSON.stringify(p));
    clone.name = p.name + SUFFIX;
    delete clone["interface-name"];
    clone["dialer-proxy"] = ENTRY_GROUP;
    return clone;
  });

  config.proxies = [...originalProxies, ...chainNodes];

  const oldGroups = Array.isArray(config["proxy-groups"])
    ? config["proxy-groups"].filter(
        (g) => g && g.name !== ENTRY_GROUP && g.name !== CHAIN_GROUP
      )
    : [];

  const entryGroup = {
    name: ENTRY_GROUP,
    type: "url-test",
    url: "https://www.gstatic.com/generate_204",
    interval: 300,
    tolerance: 50,
    proxies: entryNodes.map((p) => p.name),
  };

  const chainGroup = {
    name: CHAIN_GROUP,
    type: "select",
    proxies: chainNodes.map((p) => p.name),
  };

  config["proxy-groups"] = [chainGroup, entryGroup, ...oldGroups];

  const mainGroup = config["proxy-groups"].find((g) => g.name === "节点选择");
  if (mainGroup && Array.isArray(mainGroup.proxies)) {
    mainGroup.proxies = [
      CHAIN_GROUP,
      ...mainGroup.proxies.filter((name) => name !== CHAIN_GROUP),
    ];
  }

  return config;
}
