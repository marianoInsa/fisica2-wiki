import argparse
import json
import os
import re
import shutil

VAULT = r"D:\CODE\cerebro-digital"
MODELOS_DIR = os.path.join(VAULT, r"01_Universidad\Física 2\Modelos")
P_MD = os.path.join(MODELOS_DIR, "1. Práctica.md")
D_MD = os.path.join(MODELOS_DIR, "2. Demostraciones.md")
MC_MD = os.path.join(MODELOS_DIR, "3. Multiple Choice.md")

MC_PDFS_RES = r"D:\CARRERA\FISICA 2\000AAA\_work\mc_pdfs_resueltos.json"
IMG_MC_SRC = r"D:\CARRERA\FISICA 2\000AAA\_work\img_mc_v2"

WIKI_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEORIA_SRC = os.path.join(WIKI_ROOT, "content", "teoria.json")
PRACTICA_RES_SRC = os.path.join(WIKI_ROOT, "content", "practica_resolutions.json")
DEMOS_EXTRA_SRC = os.path.join(WIKI_ROOT, "content", "demos_extra.json")
PRACTICA_EXTRA_SRC = os.path.join(WIKI_ROOT, "content", "practica_extra.json")
MC_EXTRA_SRC = os.path.join(WIKI_ROOT, "content", "mc_extra.json")
EXAMENES_SRC = os.path.join(WIKI_ROOT, "content", "examenes_reales.json")
DATA_DIR = os.path.join(WIKI_ROOT, "public", "data")
IMG_DST = os.path.join(WIKI_ROOT, "public", "img")
ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,64}$")

BLOQUES = [
    {"id": 1, "name": "1. Electricidad", "uts": [1, 2, 3, 4, 9]},
    {"id": 2, "name": "2. Magnetismo", "uts": [5, 6, 7, 8, 10]},
    {"id": 3, "name": "3. Óptica", "uts": [11, 12, 13]},
    {"id": 4, "name": "4. Termodinámica", "uts": [14, 15]},
]

UT_NAMES = {
    1: "Electrostática",
    2: "Energía potencial eléctrica y potencial eléctrico",
    3: "Capacidad y propiedades eléctricas de la materia",
    4: "Electrodinámica",
    5: "Fuerzas magnéticas",
    6: "Campo de inducción magnética: propiedades",
    7: "Ley de Faraday",
    8: "Magnetismo en medios materiales",
    9: "Circuitos de corriente alterna",
    10: "Ecuaciones de Maxwell",
    11: "Interferencia",
    12: "Difracción",
    13: "Polarización",
    14: "Introducción a la Termodinámica",
    15: "Principios de la Termodinámica",
}

UT_TO_BLOQUE = {ut: b["name"] for b in BLOQUES for ut in b["uts"]}


def copy_vault_img(rel_path: str) -> str:
    rel_clean = rel_path.strip().replace("/", os.sep)
    src = os.path.join(VAULT, rel_clean)
    if not os.path.exists(src):
        raise FileNotFoundError(f"Missing vault image: {src}")
    fname = os.path.basename(rel_clean).replace(" ", "_")
    dst = os.path.join(IMG_DST, fname)
    shutil.copy2(src, dst)
    return fname


def rewrite_obsidian_images(md_text: str):
    imgs = []

    def repl(m):
        raw_path = m.group(1).strip()
        meta = m.group(2).strip() if m.group(2) else ""
        alt = ""
        if meta and not meta.isdigit():
            parts = [p.strip() for p in meta.split("|") if not p.strip().isdigit()]
            alt = parts[0] if parts else ""
        fname = copy_vault_img(raw_path)
        imgs.append(fname)
        alt_esc = alt.replace('"', "&quot;")
        return f'<img class="item-img" src="/img/{fname}" alt="{alt_esc}" loading="lazy" />'

    out = re.sub(r"!\[\[([^|\]]+)(?:\|([^\]]*))?\]\]", repl, md_text)
    return out, imgs


def load_practica_resolutions():
    data = json.load(open(PRACTICA_RES_SRC, encoding="utf-8"))
    return {item["id"]: item for item in data}


def parse_practica(res_map=None):
    lines = open(P_MD, encoding="utf-8").read().splitlines()
    items = []
    cur = None
    cur_ut = None

    for line in lines:
        m_ut = re.match(r"^##\s+UT\s+(\d+)\s+[—-]", line)
        if m_ut:
            cur_ut = int(m_ut.group(1))
            continue
        m_it = re.match(r"^###\s+(P-UT\d+-\d+)\s+[—-]\s+(.+)$", line)
        if m_it:
            if cur:
                items.append(cur)
            cur = {
                "id": m_it.group(1),
                "ut": cur_ut,
                "bloque": UT_TO_BLOQUE[cur_ut],
                "title": m_it.group(2).strip(),
                "body_lines": [],
            }
            continue
        if cur is not None:
            if line.strip() == "---":
                items.append(cur)
                cur = None
            else:
                cur["body_lines"].append(line)
    if cur:
        items.append(cur)

    result = []
    for it in items:
        body = "\n".join(it["body_lines"]).strip()
        # Extract source line
        src_m = re.search(r"^- \*\*Fuente:\*\*\s*(.+)$", body, re.M)
        source = src_m.group(1).strip() if src_m else ""
        # Remove metadata bullets (- **Fuente:** and - **Aparece en Modelos:**) from statement
        body_clean = re.sub(r"^- \*\*(?:Fuente|Aparece en Modelos):\*\*.*\n?", "", body, flags=re.M).strip()
        # Split at "- **Datos (SI):**"
        idx = body_clean.find("- **Datos (SI):**")
        if idx == -1:
            raise ValueError(f"Could not find '- **Datos (SI):**' in {it['id']}")
        stmt_raw = body_clean[:idx].strip()
        sol_raw = body_clean[idx:].strip()
        stmt_md, imgs = rewrite_obsidian_images(stmt_raw)
        sol_md, sol_imgs = rewrite_obsidian_images(sol_raw)
        item_obj = {
            "id": it["id"],
            "ut": it["ut"],
            "bloque": it["bloque"],
            "title": it["title"],
            "source": source,
            "statement_md": stmt_md,
            "solution_md": sol_md,
            "images": imgs + sol_imgs,
        }
        if res_map and it["id"] in res_map:
            item_obj["resolution"] = {"sections": res_map[it["id"]]["sections"]}
        result.append(item_obj)
    return result


def parse_demos():
    lines = open(D_MD, encoding="utf-8").read().splitlines()
    items = []
    cur = None
    cur_ut = None

    for line in lines:
        m_ut = re.match(r"^##\s+UT\s+(\d+)\s+[—-]", line)
        if m_ut:
            cur_ut = int(m_ut.group(1))
            continue
        m_it = re.match(r"^###\s+(D-UT\d+-\d+)\s+[—-]\s+(.+)$", line)
        if m_it:
            if cur:
                items.append(cur)
            cur = {
                "id": m_it.group(1),
                "ut": cur_ut,
                "bloque": UT_TO_BLOQUE[cur_ut],
                "title": m_it.group(2).strip(),
                "body_lines": [],
            }
            continue
        if cur is not None:
            if line.strip() == "---":
                items.append(cur)
                cur = None
            else:
                cur["body_lines"].append(line)
    if cur:
        items.append(cur)

    result = []
    for it in items:
        body = "\n".join(it["body_lines"]).strip()
        src_m = re.search(r"^- \*\*Fuente:\*\*\s*(.+)$", body, re.M)
        source = src_m.group(1).strip() if src_m else ""
        body_clean = re.sub(r"^- \*\*Fuente:\*\*.*\n?", "", body, flags=re.M).strip()
        m_dev = re.search(r"(?m)^>\s*\*\*Desarrollo:\*\*\s*\n", body_clean)
        if m_dev:
            prompt_raw = body_clean[:m_dev.start()].strip()
            deriv_block = body_clean[m_dev.end():].strip()
        else:
            m_start = re.search(r"(?m)^(?:>\s*)?(?=- \*\*Punto de partida / Hipótesis:\*\*)", body_clean)
            if not m_start:
                raise ValueError(f"Could not find '- **Punto de partida / Hipótesis:**' in {it['id']}")
            prompt_raw = body_clean[:m_start.start()].strip()
            deriv_block = body_clean[m_start.start():].strip()

        deriv_raw = "\n".join(re.sub(r"^\s*>[ \t]?", "", ln) for ln in deriv_block.splitlines()).strip()
        if not deriv_raw.startswith("- **Punto de partida / Hipótesis:**"):
            raise ValueError(f"Unexpected derivation start in {it['id']}")
        prompt_md, imgs = rewrite_obsidian_images(prompt_raw)
        deriv_md, d_imgs = rewrite_obsidian_images(deriv_raw)
        result.append({
            "id": it["id"],
            "ut": it["ut"],
            "bloque": it["bloque"],
            "title": it["title"],
            "source": source,
            "prompt_md": prompt_md,
            "derivation_md": deriv_md,
            "images": imgs + d_imgs,
        })
    return result


def parse_mc_modelos():
    lines = open(MC_MD, encoding="utf-8").read().splitlines()
    items = []
    cur = None
    cur_ut = None

    for line in lines:
        m_ut = re.match(r"^##\s+UT\s+(\d+)\s+[—-]", line)
        if m_ut:
            cur_ut = int(m_ut.group(1))
            continue
        m_it = re.match(r"^###\s+(MC-MOD-\d+)\s+[—-]\s+(.+)$", line)
        if m_it:
            if cur:
                items.append(cur)
            cur = {
                "id": m_it.group(1),
                "ut": cur_ut,
                "bloque": UT_TO_BLOQUE[cur_ut],
                "heading": m_it.group(2).strip(),
                "body_lines": [],
            }
            continue
        if cur is not None:
            cur["body_lines"].append(line)
    if cur:
        items.append(cur)

    result = []
    for it in items:
        body_lines = it["body_lines"]
        source = ""
        resp_raw = ""
        just = ""
        content_lines = []
        for ln in body_lines:
            if ln.startswith("- **Origen:**"):
                source = ln.replace("- **Origen:**", "").strip()
            elif ln.startswith("> **Respuesta correcta:**"):
                resp_raw = ln.replace("> **Respuesta correcta:**", "").strip()
            elif ln.startswith("> **Justificación (1 oración):**"):
                just = ln.replace("> **Justificación (1 oración):**", "").strip()
            elif re.match(r"^#\s+\d+\.", ln):
                continue
            else:
                content_lines.append(ln)

        content = "\n".join(content_lines).strip()
        content_rewritten, imgs = rewrite_obsidian_images(content)

        # Extract options a..j if formatted as standard lines
        options = []
        q_extra_lines = []
        for ln in content_rewritten.splitlines():
            clean_ln = ln.replace("\u00a0", " ").strip()
            if clean_ln == "Seleccione una:":
                continue
            m_opt = re.match(r"^(?:==)?([a-j])\.(?:==)?\s*(.+)$", clean_ln)
            if m_opt:
                opt_txt = re.sub(r"==$", "", m_opt.group(2)).strip()
                options.append({"letra": m_opt.group(1), "texto": opt_txt})
            else:
                q_extra_lines.append(ln)

        q_text = it["heading"]
        extra = "\n".join(q_extra_lines).strip()
        if extra:
            q_text = q_text + "\n\n" + extra

        # Determine correct letter(s) or text
        correct_letters = re.findall(r"\b([a-j])\.", resp_raw)
        if not correct_letters:
            m_single = re.match(r"^([a-j])(?:\b|\s|[,;])", resp_raw)
            if m_single and options and any(o["letra"] == m_single.group(1) for o in options):
                correct_letters = [m_single.group(1)]

        nota_moodle = None
        if "CORRECCIÓN" in resp_raw or "Nota" in resp_raw:
            nota_moodle = resp_raw

        result.append({
            "id": it["id"],
            "ut": it["ut"],
            "bloque": it["bloque"],
            "origin": "modelos",
            "source": source,
            "question_md": q_text,
            "options": options,
            "correct": correct_letters if correct_letters else [],
            "correct_text": resp_raw,
            "justification": just,
            "nota_moodle": nota_moodle,
            "images": imgs,
        })
    return result


def load_mc_pdfs():
    raw = json.load(open(MC_PDFS_RES, encoding="utf-8"))
    result = []
    for q in raw:
        copied_imgs = []
        for im in q.get("imagenes", []):
            src = os.path.join(IMG_MC_SRC, im)
            if not os.path.exists(src):
                raise FileNotFoundError(f"Missing PDF MC image: {src}")
            dst = os.path.join(IMG_DST, im)
            shutil.copy2(src, dst)
            copied_imgs.append(im)

        result.append({
            "id": q["id"],
            "ut": q["ut"],
            "bloque": q["bloque"],
            "origin": "pdf",
            "source": f"{q['pdf']} (#{q['num']})",
            "question_md": q["pregunta"],
            "options": [{"letra": o["letra"], "texto": o["texto"]} for o in q["opciones"]],
            "correct": q["correctas_negrita"],
            "correct_text": "",
            "justification": q["justificacion"],
            "nota_moodle": q.get("nota_moodle"),
            "images": copied_imgs,
        })
    return result


def load_teoria():
    data = json.load(open(TEORIA_SRC, encoding="utf-8"))
    return sorted(data, key=lambda x: x["ut"])


def load_optional_json(path: str):
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def validate_svg_diagram(diag: dict, label: str):
    svg = (diag.get("svg") or "").strip()
    cap = (diag.get("caption") or "").strip()
    assert cap, f"Missing diagram caption in {label}"
    assert svg.startswith("<svg") and svg.endswith("</svg>"), f"Invalid SVG wrapper in {label}"
    assert 'role="img"' in svg and "viewBox=" in svg and "aria-label=" in svg, f"SVG accessibility attrs missing in {label}"
    assert "<script" not in svg.lower() and not re.search(r"\bon[a-z]+\s*=", svg, re.I), f"Unsafe SVG content in {label}"


def load_demos_extra():
    out = []
    for item in load_optional_json(DEMOS_EXTRA_SRC):
        ut = item["ut"]
        out.append({
            **item,
            "bloque": item.get("bloque") or UT_TO_BLOQUE[ut],
            "images": item.get("images", []),
        })
    return out


def load_practica_extra():
    out = []
    for item in load_optional_json(PRACTICA_EXTRA_SRC):
        ut = item["ut"]
        out.append({
            **item,
            "bloque": item.get("bloque") or UT_TO_BLOQUE[ut],
            "images": item.get("images", []),
        })
    return out


def load_mc_extra():
    out = []
    for item in load_optional_json(MC_EXTRA_SRC):
        ut = item["ut"]
        out.append({
            **item,
            "bloque": item.get("bloque") or UT_TO_BLOQUE[ut],
            "origin": item.get("origin", "modelos"),
            "correct_text": item.get("correct_text", ""),
            "nota_moodle": item.get("nota_moodle"),
            "images": item.get("images", []),
        })
    return out


def load_examenes_reales():
    return load_optional_json(EXAMENES_SRC)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()

    os.makedirs(DATA_DIR, exist_ok=True)
    if os.path.exists(IMG_DST):
        shutil.rmtree(IMG_DST)
    os.makedirs(IMG_DST, exist_ok=True)

    teoria = load_teoria()
    practica_res = load_practica_resolutions()
    practica_base = parse_practica(practica_res)
    practica_extra = load_practica_extra()
    practica = practica_base + practica_extra
    demos_base = parse_demos()
    demos_extra = load_demos_extra()
    demos = demos_base + demos_extra
    mc_mod = parse_mc_modelos()
    mc_pdf = load_mc_pdfs()
    mc_extra = load_mc_extra()
    mc_all = mc_pdf + mc_mod + mc_extra
    examenes = load_examenes_reales()

    units_meta = []
    for ut in range(1, 16):
        units_meta.append({
            "ut": ut,
            "name": UT_NAMES[ut],
            "bloque": UT_TO_BLOQUE[ut],
            "counts": {
                "teoria": sum(1 for x in teoria if x["ut"] == ut),
                "practica": sum(1 for x in practica if x["ut"] == ut),
                "demo": sum(1 for x in demos if x["ut"] == ut),
                "mc": sum(1 for x in mc_all if x["ut"] == ut),
            },
        })

    meta = {
        "bloques": BLOQUES,
        "units": units_meta,
        "totals": {
            "teoria": len(teoria),
            "practica": len(practica),
            "demo": len(demos),
            "mc": len(mc_all),
            "mc_pdf": len(mc_pdf),
            "mc_modelos": len(mc_mod),
            "mc_extra": len(mc_extra),
            "examenes": len(examenes),
            "all": len(teoria) + len(practica) + len(demos) + len(mc_all),
        },
    }

    with open(os.path.join(DATA_DIR, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    with open(os.path.join(DATA_DIR, "teoria.json"), "w", encoding="utf-8") as f:
        json.dump(teoria, f, ensure_ascii=False, indent=2)
    with open(os.path.join(DATA_DIR, "practica.json"), "w", encoding="utf-8") as f:
        json.dump(practica, f, ensure_ascii=False, indent=2)
    with open(os.path.join(DATA_DIR, "demostraciones.json"), "w", encoding="utf-8") as f:
        json.dump(demos, f, ensure_ascii=False, indent=2)
    with open(os.path.join(DATA_DIR, "mc.json"), "w", encoding="utf-8") as f:
        json.dump(mc_all, f, ensure_ascii=False, indent=2)
    with open(os.path.join(DATA_DIR, "examenes_reales.json"), "w", encoding="utf-8") as f:
        json.dump(examenes, f, ensure_ascii=False, indent=2)

    print("Compiled:", json.dumps(meta["totals"], ensure_ascii=False))

    if args.check:
        assert len(teoria) == 15, f"Expected 15 teoria, got {len(teoria)}"
        assert [t["ut"] for t in teoria] == list(range(1, 16)), "Teoria UTs must be 1..15"
        for t in teoria:
            ut = t["ut"]
            assert t["id"] == f"T-UT{ut:02d}", f"Invalid teoria id: {t['id']}"
            assert t["title"] == UT_NAMES[ut], f"Title mismatch in {t['id']}: {t['title']}"
            assert t["bloque"] == UT_TO_BLOQUE[ut], f"Bloque mismatch in {t['id']}: {t['bloque']}"
            assert t.get("one_liner", "").strip(), f"Empty one_liner in {t['id']}"
            assert t.get("example", "").strip(), f"Empty example in {t['id']}"
            assert len(t.get("theory", [])) >= 4, f"Too few theory paragraphs in {t['id']}"
            assert len(t.get("formulas", [])) >= 2, f"Too few formulas in {t['id']}"
            for fm in t["formulas"]:
                for k in ("name", "latex", "meaning", "intuition"):
                    assert fm.get(k, "").strip(), f"Empty formula.{k} in {t['id']}"
            assert len(t.get("tips", [])) >= 2, f"Too few tips in {t['id']}"
        teoria_blob = json.dumps(teoria, ensure_ascii=False)
        assert "fotometr" not in teoria_blob.lower(), "Fotometria found in teoria"
        assert not re.search(r"<(strong|em|sub|sup|span|br|div|p|code)\b", teoria_blob), "Raw HTML tag found in teoria"
        assert len(practica_base) == 40, f"Expected 40 practica_base, got {len(practica_base)}"
        assert len(practica_res) == 40, f"Expected 40 practica_resolutions, got {len(practica_res)}"
        assert set(practica_res.keys()) == {p["id"] for p in practica_base}, "Practica resolution IDs mismatch"
        assert len(practica) == 40 + len(practica_extra), f"Unexpected practica count: {len(practica)}"
        for p in practica:
            res = p.get("resolution", {})
            secs = res.get("sections", [])
            assert len(secs) == 4, f"{p['id']} must have 4 sections, got {len(secs)}"
            for s_idx, sec in enumerate(secs):
                sec_sum = sec.get("summary", "").strip()
                assert sec_sum and "\n" not in sec_sum, f"Invalid section summary in {p['id']} sec {s_idx}"
                assert not re.search(r"[.!?]\s+[A-ZÁÉÍÓÚÑ]", sec_sum), f"Multi-sentence section summary in {p['id']}: {sec_sum}"
                steps = sec.get("steps", [])
                assert len(steps) >= 1, f"{p['id']} sec {s_idx} has no steps"
                for st_idx, st in enumerate(steps):
                    st_sum = st.get("summary", "").strip()
                    assert st_sum and "\n" not in st_sum, f"Invalid step summary in {p['id']} sec {s_idx} step {st_idx}"
                    assert not re.search(r"[.!?]\s+[A-ZÁÉÍÓÚÑ]", st_sum), f"Multi-sentence step summary in {p['id']}: {st_sum}"
                    if s_idx == 0 and st_idx == 0:
                        validate_svg_diagram(st.get("diagram", {}), p["id"])
                    else:
                        assert st.get("content_md", "").strip(), f"Empty content_md in {p['id']} sec {s_idx} step {st_idx}"
        assert len(demos_base) == 23, f"Expected 23 demos_base, got {len(demos_base)}"
        assert len(demos) == 23 + len(demos_extra), f"Unexpected demos count: {len(demos)}"
        for dm in demos:
            assert (dm.get("title") or "").strip(), f"Empty title in {dm['id']}"
            assert (dm.get("source") or "").strip(), f"Empty source in {dm['id']}"
            assert (dm.get("prompt_md") or "").strip(), f"Empty prompt_md in {dm['id']}"
            assert (dm.get("derivation_md") or "").strip(), f"Empty derivation_md in {dm['id']}"
            assert dm["derivation_md"].startswith("- **Punto de partida / Hipótesis:**"), f"Unexpected derivation start in {dm['id']}"
            for field in ("prompt_md", "derivation_md"):
                assert not re.search(r"(?m)^\s*>", dm[field]), f"Blockquote prefix '>' leaked in {dm['id']}.{field}"
                assert "**Desarrollo:**" not in dm[field], f"Dangling '**Desarrollo:**' leaked in {dm['id']}.{field}"
        assert len(mc_pdf) == 691, f"Expected 691 mc_pdf, got {len(mc_pdf)}"
        assert len(mc_mod) == 87, f"Expected 87 mc_mod, got {len(mc_mod)}"
        assert len(mc_all) == 691 + 87 + len(mc_extra), f"Unexpected mc_all count: {len(mc_all)}"
        all_ids = []
        for col in (teoria, practica, demos, mc_all):
            for item in col:
                iid = item["id"]
                assert ID_RE.match(iid), f"Invalid item id: {iid}"
                ut = item["ut"]
                assert ut in range(1, 16), f"Invalid ut {ut} in {iid}"
                assert item["bloque"] == UT_TO_BLOQUE[ut], f"Bloque mismatch in {iid}: {item['bloque']}"
                all_ids.append(iid)
        assert len(all_ids) == len(set(all_ids)), "Duplicate item IDs across datasets"
        all_id_set = set(all_ids)
        for col in (practica, demos, mc_all):
            for item in col:
                for im in item.get("images", []):
                    assert os.path.exists(os.path.join(IMG_DST, im)), f"Missing img {im}"
        u14_39 = next(q for q in mc_all if q["id"] == "MC-UT14-39")
        assert u14_39["images"] == [], f"MC-UT14-39 must have 0 images, got {u14_39['images']}"
        referenced_imgs = {im for col in (practica, demos, mc_all) for item in col for im in item.get("images", [])}
        actual_imgs = set(os.listdir(IMG_DST))
        assert referenced_imgs == actual_imgs, f"Orphan/missing imgs diff: {actual_imgs ^ referenced_imgs}"
        for q in mc_all:
            assert q.get("origin") in ("pdf", "modelos"), f"Invalid origin in {q['id']}: {q.get('origin')}"
            assert (q.get("question_md") or "").strip(), f"Empty question_md in {q['id']}"
            assert (q.get("justification") or "").strip(), f"Empty justification in {q['id']}"
            opts = q.get("options", [])
            corr = q.get("correct", [])
            assert len(opts) >= 2, f"{q['id']} has < 2 options: {opts}"
            assert len(corr) >= 1, f"{q['id']} has empty correct: {q.get('correct_text')}"
            letters = [o["letra"] for o in opts]
            assert len(letters) == len(set(letters)), f"{q['id']} has duplicate option letters: {letters}"
            for c in corr:
                assert c in letters, f"{q['id']} correct '{c}' not in {letters}"
        exam_ids = []
        for ex in examenes:
            ex_id = ex.get("id", "")
            assert ID_RE.match(ex_id), f"Invalid exam id: {ex_id}"
            exam_ids.append(ex_id)
            assert (ex.get("title") or "").strip(), f"Empty exam title in {ex_id}"
            assert (ex.get("date") or "").strip(), f"Empty exam date in {ex_id}"
            assert ex.get("duration_min", 0) > 0, f"Invalid duration_min in {ex_id}"
            assert ex.get("total_points", 0) > 0, f"Invalid total_points in {ex_id}"
            ex_items = ex.get("items", [])
            assert len(ex_items) >= 1, f"Empty items in {ex_id}"
            assert abs(sum(it.get("points", 0) for it in ex_items) - ex["total_points"]) < 1e-6, f"Points sum mismatch in {ex_id}"
            for idx_it, it in enumerate(ex_items, 1):
                assert it.get("ut") in range(1, 16), f"Invalid ut in {ex_id} item {idx_it}"
                assert (it.get("title") or "").strip(), f"Empty title in {ex_id} item {idx_it}"
                assert (it.get("prompt_md") or "").strip(), f"Empty prompt_md in {ex_id} item {idx_it}"
                assert (it.get("solution_md") or "").strip(), f"Empty solution_md in {ex_id} item {idx_it}"
                if it.get("ref_id"):
                    assert it["ref_id"] in all_id_set, f"Unknown ref_id {it['ref_id']} in {ex_id}"
                if it.get("diagram"):
                    validate_svg_diagram(it["diagram"], f"{ex_id} item {idx_it}")
        assert len(exam_ids) == len(set(exam_ids)), "Duplicate exam IDs in examenes_reales"
        for fn in ("meta.json", "teoria.json", "practica.json", "demostraciones.json", "mc.json", "examenes_reales.json"):
            txt = open(os.path.join(DATA_DIR, fn), encoding="utf-8").read().lower()
            assert "fotometría" not in txt and "candela" not in txt, f"Fotometria found in {fn}"
        print(f"CHECK PASSED: {meta['totals']['all']} items ({len(examenes)} examenes), all images present, 0 Fotometria.")


if __name__ == "__main__":
    main()
