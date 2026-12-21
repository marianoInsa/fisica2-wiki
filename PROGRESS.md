# PROGRESS — Física 2 Wiki (Final 18/02/2027)

## Meta y Contexto
- **Examen final:** 18 de febrero de 2027 (59 días desde el 21/12/2026).
- **Objetivo:** Aprobar el examen final (umbral 6/10).
- **Exclusión explícita:** `Informes aprobados (lab)` queda fuera del alcance (no entra en el examen).

---

## Reglas de Trabajo Atómico
1. **Un solo paso atómico por turno** y esperar confirmación explícita antes de avanzar al siguiente.
2. **Checkpoint obligatorio** en este archivo al cerrar cada paso (lo hecho, hallazgos clave, próximo paso). Cualquier chat limpio puede retomar leyendo únicamente `PROGRESS.md`.
3. **Presupuesto multimedia acotado:** auditar PDFs con texto vía `pypdf` (0 imágenes); procesar PDFs escaneados en micro-lotes de máx. 5 páginas (o en subagente limpio).
4. **Privacidad y rigor:** jamás subir fotos crudas ni nombres/apellidos de alumnos al repositorio; auditar toda fórmula y cálculo antes de volcarlo a Markdown/LaTeX o SVG.

---

## Arquitectura y Estado Base de `fisica2-wiki`
- **Dataset base:** 856 ítems (`15` teoría en `content/teoria.json`, `40` práctica + `content/practica_resolutions.json`, `23` demostraciones, `778` MC = `691` PDF + `87` Modelos).
- **Decisión técnica:** versionar el contenido nuevo dentro de `content/` (`demos_extra.json`, `practica_extra.json`, `mc_extra.json`, `examenes_reales.json`) fusionado por `scripts/build_data.py` con `--check`, sin romper IDs existentes ni el esquema D1 (`kind IN ('teoria', 'practica', 'demo', 'mc')`, `unit BETWEEN 1 AND 15`, IDs `^[A-Za-z0-9_-]+$`, máx. 64 chars).

---

## Plano Exacto del Examen Final Real (16/04/2026 — 10 puntos, 60 min)
1. **(2 pts) Deducción UT1:** Campo eléctrico de hilo cargado uniformemente de longitud $L$ a distancia $y$ equidistante de los extremos.
2. **(2 pts) Práctica UT6:** Espira plana $R = 5\text{ cm}$ en plano $XZ$ con $I = 1\text{ A}$; ubicación y sentido de hilo infinito con $I = 10\text{ A}$ que anula $\vec{B}$ en el centro.
3. **(2 pts) Práctica UT14:** Temperatura de equilibrio en calorímetro con $0{,}5\text{ L}$ de agua a $20\,^\circ\text{C}$ y $200\text{ g}$ de cobre a $100\,^\circ\text{C}$ ($c_{\text{Cu}} = 0{,}092\text{ cal/g}\cdot\text{K}$).
4. **(1 pt) MC + esquema UT7 (Lenz):** Espira en plano del papel al acercar polo norte de imán (sentido de corriente inducida).
5. **(1 pt) MC UT2:** Movimiento de carga negativa liberada en campo eléctrico uniforme (hacia mayor potencial / menor energía potencial eléctrica).
6. **(1 pt) MC UT11:** Condiciones de las ondas para analizar interferencia (auditar enunciado y opciones exactas en Paso 8).
7. **(1 pt) Análisis dimensional UT10:** Amplitud del vector de Poynting ($S_0 = E_0^2 / (\mu_0 c) \implies \text{W/m}^2$).

---

## Inventario de Material Nuevo (`tutorial para aprobar f2`, sin labs)

### Ya relevados
- `modelo final f2 2026.PNG` (Final 16/04/2026).
- `formulero + aesthetic.pdf` (2 págs.: hoja oficial de fórmulas UT1–UT13 + constantes + convenciones Kirchhoff + fórmulas extra).
- **6 fotos de parciales 2026** (1er parcial: com1 tema 1, com2 tema 1, com2 tema 2, recu; 2do parcial: com1, com2; desarrollos relevados: capacitor cilíndrico, Ley de Joule, hilo recto por Biot-Savart, $I_{\text{ef}} = I_0/\sqrt{2}$).
- `2do parcial/Demostraciones/U5..U8` (15 págs. total): Fuerza sobre conductor, Efecto Hall, Biot-Savart hilo recto, Eje de espira circular, Solenoide, Toroide, $I_d = dQ/dt$, Espira rotatoria ($\varepsilon = NBA\omega\sin\omega t$), fem circuito cerrado + $F = B^2L^2v/R$, fem circuito abierto, $E$ inducido por $B(t)$, Autoinducción $L$, Energía $U = \frac{1}{2}LI^2$, Inductores serie/paralelo, $B_M = \mu_0 M$, $\oint \vec{H}\cdot d\vec{l} = I$.
- `3er parcial/teoria y demostraciones/Demostraciones.pdf` (3 págs.): Poynting $S = \varepsilon_0 c E^2$, Faraday integral, Young, películas delgadas, Brewster.
- `1er parcial/modelos parcial/Modelos f2.pdf` (11 págs.): resolución final 16/04/2026 + parciales 2022 IQ/IEM/ISI.
- `3er parcial/modelos parcial/modelos 3er parcial f2.pdf` (5 págs.): 3er parcial 2025 ISI/IQ/Intensivo (incluye desfase $90^\circ$ en inductor puro y análisis dimensional de Poynting).
- `2do parcial/modelos parcial/2do parcial 2025 F2.pdf` (15 págs.): 2do parcial 2025 Tema 1/2 y Recu 2do parcial 2025 relevados en 3 micro-lotes de 5 págs. en Paso 9.
- `1er parcial/Teoria/UT1..UT4.pdf`, `2do parcial/teoria/UT5..UT8.pdf`, `3er parcial/teoria y demostraciones/U10 Ecuaciones de Maxwell.pdf` (9 PDFs de teoría auditados por texto vía `pypdf` en Paso 2).
- `1er parcial/Demostraciones/U1..U4 Deducciones.pdf` (4 PDFs de deducciones auditados por títulos vía `pypdf` en Paso 2).

### Erratas detectadas en material manuscrito (corregir al transcribir)
- `3er parcial/Demostraciones.pdf` p. 2 (películas delgadas): escribió $2t = (m + \frac{1}{2})\lambda \cdot n$ en vez de $2nt = (m + \frac{1}{2})\lambda$.
- `3er parcial/Demostraciones.pdf` p. 3 (Young posiciones lineales): escribió $y_o = (m + \frac{1}{2})\frac{\lambda}{L}$ en vez de $y_o = (m + \frac{1}{2})\frac{\lambda L}{d}$.
- `2do parcial/teoria/UT8 Magnetismo en Medios Materiales.pdf` p. 4: mezcla descripciones de paramagnéticos/ferromagnéticos/diamagnéticos; mantener la clasificación correcta ya auditada en `content/teoria.json`.

### Pendientes de relevamiento
- Ninguno: el 100% del material no-laboratorio fue relevado y auditado.

---

## Reporte de Brechas — Auditoría Textual (Paso 2)

### A. Brechas en `content/teoria.json` y Machete de Fórmulas (vs. PDFs de Teoría + `formulero + aesthetic.pdf`)
- **UT 1:** Agregar fórmula de **hilo finito** ($E_y = \frac{k_e \lambda L}{y\sqrt{(L/2)^2 + y^2}}$ y límite $L\to\infty$, tomada en Final 16/04/2026), anillo en su eje ($E_x = \frac{k_e Q x}{(x^2+a^2)^{3/2}}$), disco en su eje ($E_x = \frac{\sigma}{2\varepsilon_0}[1 - x/\sqrt{x^2+R^2}]$), forma por componentes cartesianas del formulero, **forma diferencial de Ley de Gauss** ($\nabla\cdot\vec{E} = \rho/\varepsilon_0$ vía Teorema de la Divergencia) y propiedad de $\vec{E}\perp$ superficie en conductor en equilibrio.
- **UT 2:** Incorporar mención a **Ecuaciones de Poisson y Laplace** ($\nabla^2 V = -\rho/\varepsilon_0$, $\nabla^2 V = 0$), potencial de dipolo arbitrario ($V = \frac{k_e p \cos\theta}{r^2}$) y alinear signos de $\Delta V_{AB} = -\int_A^B \vec{E}\cdot d\vec{l}$ con el formulero ($\Delta V_{\sigma AB} = \frac{\sigma}{2\varepsilon_0}(x_A - x_B)$ y $\Delta V_{AB} = \frac{\lambda}{2\pi\varepsilon_0}\ln(r_A/r_B)$ con $r_A \ge r_B$).
- **UT 3:** Agregar distinción **dieléctrico polar vs. no polar**, explicación microscópica de $\sigma_p$ de polarización, ecuación $\oint \vec{P}\cdot d\vec{S} = -Q_p$ del formulero, método nodos/ramas para serie-paralelo y tip de gráfico $V(q)$ (pendiente $= 1/C$).
- **UT 4:** Agregar **Ecuación de continuidad** ($\nabla\cdot\vec{J} = -\partial\rho/\partial t$), **modelo clásico del conductor** ($\vec{E}=\rho\vec{J}$, tiempo de relajación $\tau$, velocidad límite $qE/k$), $N = \frac{\delta}{P_{\text{mol}}}N_A$ (del formulero), $\alpha < 0$ en semiconductores, convención de signos Kirchhoff del formulero y tip de resistencia interna mínima para máxima energía entregada.
- **UT 5:** Alinear notación del formulero ($d\vec{F} = I\,d\vec{l}\times\vec{B}$, $V_H = R_H B d I / A$ con $A = d\cdot t$, $\vec{\mu}=I\vec{A}$, $T=2\pi/\omega=1/f$, $F_c=mv^2/R$) y aclarar $\oint I\,d\vec{l}\times\vec{B} = \vec{0}$ en espira cerrada con $\vec{B}$ uniforme.
- **UT 6:** Promover campo en eje de espira $B = \frac{\mu_0 I R^2}{2(R^2+x^2)^{3/2}}$ a la fórmula principal, sumar definición internacional de Ampere ($2\times 10^{-7}\text{ N/m}$ a $1\text{ m}$), Ley de Gauss magnética ($\oint \vec{B}\cdot d\vec{A} = 0$) y enlace con corriente estacionaria vs. desplazamiento (final de UT6).
- **UT 7:** Agregar derivada completa de Faraday del formulero ($\varepsilon = -N[\frac{dB}{dt}S\cos\theta + B\frac{dS}{dt}\cos\theta - BS\frac{d\theta}{dt}\sin\theta]$), **inductores en serie y paralelo**, fuerza externa en varilla ($F = B^2L^2v/R$) y contraste varilla aislada (circuito abierto) vs. circuito cerrado.
- **UT 8:** Alinear notación alternativa $\psi_m \equiv \chi_m$ del formulero ($\vec{M}=\psi_m\vec{H}$, $\mu=\mu_0(1+\psi_m)$), Anillo de Rowland y medios isotrópicos vs. anisotrópicos (manteniendo clasificación correcta frente a la errata de `UT8.pdf` p. 4).
- **UT 9:** Alinear impedancia compleja $Z = R + (X_L - X_C)j$, $i(t) = \frac{V_0}{Z_0}\cos(2\pi f t - \varphi)$ y $P_{\text{reac}} = I_{\text{ef}}^2(X_L - X_C)$ del formulero.
- **UT 10:** Agregar $\vec{B} = \frac{1}{\omega}\vec{k}\times\vec{E}$, $\vec{S}(x,t) = \frac{E_0^2}{\mu_0 c}\cos^2(kx-\omega t)\hat{u}$, **análisis dimensional explícito de $S_0$** ($\text{W/m}^2$, Final 16/04/2026), espectro electromagnético (ej. microondas $f \sim 10^{10}\text{ Hz} \implies \lambda \sim \text{cm}$) y perpendicularidad $\vec{E},\vec{B}\perp\vec{k}$ desde Gauss.
- **UT 11–UT 13:** Alinear notación de difracción del formulero ($\beta = \frac{2\pi}{\lambda}a\sin\theta$, $\phi = \frac{2\pi d}{\lambda}\sin\theta$, patrón combinado $I = I_0\cos^2(\phi/2)[\frac{\sin(\beta/2)}{\beta/2}]^2$ aclarando el factor 2 respecto a $\beta/2$) y agregar en UT13 que el eje de transmisión de un Polaroid es **perpendicular a las cadenas largas de hidrocarburos**.

### B. Brechas en `demostraciones.json` (23 existentes vs. `U1–U4`, `U5–U8`, `3er parcial` y exámenes 2025–2026)
- **Bloque 1 (`UT1–UT4`, `UT9` — Paso 6):**
  - UT1: **Hilo finito** longitud $L$ a distancia $y$ equidistante + límite $L\to\infty$ (Final 16/04/2026); anillo/disco/placas paralelas; **forma diferencial de Gauss** (Teorema de la Divergencia).
  - UT2: $\Delta V$ de hilo infinito y plano infinito + potencial de dipolo + Poisson/Laplace.
  - UT3: **Capacitor cilíndrico** (Parcial 2026) y **esférico**; energía $U = \frac{1}{2}CV^2$ y densidad $u_e$; densidad de polarización $\sigma_p$.
  - UT4: **Ley de Joule / Potencia en resistor** (Recu Parcial 2026); $I = n q v_d A$ y Ecuación de Continuidad; resistencias serie/paralelo.
  - UT9: **Desfase $90^\circ$ en circuito inductivo puro** (3er Parcial 2025).
- **Bloques 2–3 (`UT5–UT8`, `UT10–UT13` — Paso 7):**
  - UT5: Fuerza magnética sobre conductor con corriente ($\vec{F}_m = I\vec{l}\times\vec{B}$).
  - UT6: Hilo recto infinito **por Biot-Savart** (Parcial 2026); eje de espira circular; solenoide y toroide (3 regiones); corriente de desplazamiento $I_d = dQ/dt$.
  - UT7: **fem en espira rotatoria** ($\varepsilon = NBA\omega\sin\omega t$); fem circuito abierto vs. cerrado + $F=B^2L^2v/R$; $E$ inducido por $B(t)$ ($E = -\frac{r}{2}\frac{dB}{dt}$); autoinducción $L$, energía $U=\frac{1}{2}LI^2$ e inductores serie/paralelo.
  - UT8: $B_M = \mu_0 M$ y deducción de $\oint \vec{H}\cdot d\vec{l} = I_{\text{libre}}$.
  - UT10: Vector de Poynting ($S = \varepsilon_0 c E^2$) + **análisis dimensional de $S_0$** (Final 16/04/2026) + forma integral de Faraday.
  - UT11/UT13: Refuerzo de posiciones lineales en Young (corrigiendo las 2 erratas manuscritas).

---

## Checklist de los 12 Pasos Atómicos
- [x] **Paso 1:** Crear `PROGRESS.md` (trackeado en Git) con mapa maestro, inventario y plano del final 16/04/2026.
- [x] **Paso 2:** Auditar por texto (`pypdf`) los 9 PDFs de Teoría (`UT1–UT8`, `U10`) + títulos de `U1–U4 Deducciones.pdf` contra `content/teoria.json` y `public/data/demostraciones.json`.
- [x] **Paso 3:** Actualizar `content/teoria.json` — Bloque 1 (`UT1–UT4`, `UT9`).
- [x] **Paso 4:** Actualizar `content/teoria.json` — Bloques 2–4 (`UT5–UT8`, `UT10–UT15`).
- [x] **Paso 5:** Extender `scripts/build_data.py` para cargar y validar datasets extra en `content/` (`--check`).
- [x] **Paso 6:** Agregar nuevas Demostraciones clave — Bloque 1 (`UT1–UT4`, `UT9`) en `content/demos_extra.json`.
- [x] **Paso 7:** Agregar nuevas Demostraciones clave — Bloques 2–3 (`UT5–UT8`, `UT10–UT13`) en `content/demos_extra.json`.
- [x] **Paso 8:** Integrar Final Real 16/04/2026 + Parciales 2026 en `content/practica_extra.json`, `content/mc_extra.json` y `content/examenes_reales.json`.
- [x] **Paso 9:** Integrar Parciales 2025 (3er parcial + 1er parcial + `2do parcial 2025 F2.pdf` en micro-lotes de máx. 5 págs.).
- [x] **Paso 10:** Mejorar `#simulacro` en `public/app.js` y `public/styles.css` (Modo Final Real 10 pts · 60 min + Exámenes Reales Resueltos).
- [x] **Paso 11:** Implementar Roadmap hacia el 18/02/2027 en `public/app.js` y `public/styles.css` (cuenta regresiva + avance en vivo desde `state.progress`).
- [x] **Paso 12:** Verificación integral (`npm run build:data`, `npm run ci:check`, prueba local `wrangler dev`, auditoría de seguridad/privacidad).

---

## Próximo Paso Inmediato
- **Completado:** Todos los 12 pasos atómicos fueron ejecutados y verificados (`931` ítems + `1` examen real, `0` errores de consola/KaTeX en lo nuevo, `0` Fotometría, `0` fugas de privacidad). Listo para commits atómicos cuando el usuario indique.
