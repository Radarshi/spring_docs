"""Build a local, versioned name index from official Spring artifacts. No JARs are executed."""
import concurrent.futures as futures
import io
import json
from pathlib import Path
from urllib.request import urlopen
from xml.etree import ElementTree as ET
from zipfile import ZipFile

version = "7.1.1"
maven = "https://repo.maven.apache.org/maven2/org/springframework/"
docs = f"https://docs.spring.io/spring-framework/docs/{version}/javadoc-api/"


def fetch(url):
    with urlopen(url, timeout=40) as response:
        return response.read()


def artifact(name, ext):
    return fetch(f"{maven}{name}/{version}/{name}-{version}.{ext}")


def scan(module):
    with ZipFile(io.BytesIO(artifact(module, "jar"))) as jar:
        classes = {s[:-6].replace("/", ".") for s in jar.namelist()
                   if s.endswith(".class") and s.startswith("org/")}
    return module, classes


bom = ET.fromstring(artifact("spring-framework-bom", "pom"))
modules = [e.text for e in bom.findall(".//{*}dependency/{*}artifactId")]
packages = {p: [] for p in fetch(docs + "element-list").decode().splitlines() if p}
raw = fetch(docs + "type-search-index.js").decode()
for t in json.JSONDecoder().raw_decode(raw[raw.index("["):])[0]:
    if t.get("p") in packages:
        packages[t["p"]].append(t["l"])
with futures.ThreadPoolExecutor(max_workers=4) as pool:
    jars = dict(pool.map(scan, modules))
rows = []
for p, types in sorted(packages.items()):
    owners = [m for m, classes in jars.items() if any(s.rpartition(".")[0] == p for s in classes)]
    assert owners, p
    rows.append([p, owners, sorted(types)])
for m in modules:
    print(m, sum(m in owners for _, owners, _ in rows))
print("Packages:",len(rows),"Types:",sum(len(t) for _,_,t in rows))
data = {"version": version, "root": docs, "modules": modules, "packages": rows}
Path(__file__).with_name("dist").joinpath("packages.js").write_text(
    "export default "+json.dumps(data,separators=(",",":"))+"\n",encoding="utf8")
