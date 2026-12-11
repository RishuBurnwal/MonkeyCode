import json, os
p = r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\evidence\site-reverify.json"
d = json.load(open(p, encoding="utf-8"))
print("top keys:", list(d))
print("defects_fixed:", d["defects_fixed"])
print("pass:", d["pass"])
print("new_issues:", [i["id"] for i in d["new_issues"]])
c = d["checks"]
print("D1 favicon404:", c["1_console"]["favicon_404_present"],
      "| desktop errors:", c["1_console"]["desktop_total_errors"],
      "| mobile errors:", c["1_console"]["mobile_total_errors"],
      "| icon_data_uri:", c["1_console"]["icon_is_data_uri"])
print("D2 pass:", c["2_mobile_gutter"]["pass"])
for w in ("390", "320", "adversarial_360", "adversarial_768", "adversarial_1024"):
    x = c["2_mobile_gutter"][w]
    print("  ", w, "h1.left", x["h1_left"], "card.left", x["card_left"], "brand.left", x["brand_left"],
          "scrollWidth", x["scrollWidth"], "no_overflow", x["no_h_overflow"])
print("D3 pass:", c["3_desktop_alignment"]["pass"], "| gen", c["3_desktop_alignment"]["generator"],
      "| hero", c["3_desktop_alignment"]["hero"])
print("D4 pass:", c["4_tap_target"]["pass"], "|", c["4_tap_target"]["measurements"])
r = c["5_regression"]
print("regression pass:", r["pass"])
print("  title:", r["title"]["desktop"], "| cards:", r["feature_cards"]["desktop_features"],
      "| distinct:", r["idea_generator"]["distinct_count"],
      "| theme differs:", r["theme"]["bg_differs"], "| persisted:", r["theme"]["persisted"])
print("  served:", r["served_vs_disk"]["status"], r["served_vs_disk"]["content_type"],
      r["served_vs_disk"]["served_size"], "bytes | hash_match:", r["served_vs_disk"]["hash_match"])
print("  sha256:", r["served_vs_disk"]["served_sha256"])
print("screenshots:")
for k, v in c["screenshots"].items():
    print("  ", k, v["exists"], v["bytes"], v["sha256"][:16])
required = ["meta", "runs", "checks", "defects_fixed", "new_issues", "pass"]
missing = [k for k in required if k not in d]
print("missing top-level keys:", missing)
for k in ("D1", "D2", "D3", "D4"):
    assert k in d["defects_fixed"], k
print("OK: JSON valid and all required defects_fixed keys present.")
