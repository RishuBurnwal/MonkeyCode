import json
d = json.load(open(r"C:\Users\rishu\Desktop\MonkeyCode\audit-report\scratch\_site_browser.json", encoding="utf-8"))
init = d["runs"]["desktop"]["initial"]
print("dup ids:", init["ids"])
print("headerBg:", init["headerBg"], "backdrop:", init["headerBackdrop"])
print("body transition:", init["transition"])
print("overflow offenders desktop:", init["overflowOffenderCount"], init["overflowOffenders"])
print("viewport/scroll desktop:", init["viewportW"], init["docScrollWidth"], init["docClientWidth"], init["bodyScrollWidth"])
print("btn count:", init["btnCount"], "aria-live:", init["ideaAriaLive"])
print()
print("desktop requests:", d["runs"]["desktop"]["rec"]["requests"])
print("desktop responses:", [(r['status'], r['url']) for r in d["runs"]["desktop"]["rec"]["responses"]])
print()
print("toggled back state:", d["runs"]["desktop"]["theme"]["toggled_back"]["dataTheme"],
      d["runs"]["desktop"]["theme"]["toggled_back"]["bodyBg"])
print("toggle label/aria after dark:", d["runs"]["desktop"]["theme"]["toggle_after"]["toggleLabel"],
      d["runs"]["desktop"]["theme"]["toggle_after"]["toggleAriaPressed"],
      d["runs"]["desktop"]["theme"]["toggle_after"]["toggleAriaLabel"])
print()
print("mobile tap targets:", d["runs"]["mobile"]["tap_targets"])
print("mobile initial bodyBg:", d["runs"]["mobile"]["initial"]["bodyBg"], "theme:", d["runs"]["mobile"]["initial"]["dataTheme"])
print("mobile overflow offenders:", d["runs"]["mobile"]["initial"]["overflowOffenderCount"], d["runs"]["mobile"]["initial"]["overflowOffenders"])
print("mobile requests:", d["runs"]["mobile"]["rec"]["requests"])
