# weirder-ci

Táto vetva nemá nič z kódu Paintiana. Slúži len na to, aby sa appka **weirder.** (repozitár RastoDee/weirder)
dala podpísať a nahrať do TestFlightu kľúčmi App Store Connect, ktoré sú uložené v tomto repozitári.

- commit označený `[bundle]`: zaregistruje u Applu identifikátor `app.weirder` (ak ešte nie je) a vypíše stav
- commit označený `[testflight]`: zostaví weirder. z jeho repozitára, podpíše a nahrá do TestFlightu
