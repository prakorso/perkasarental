import re, sys, json, collections, os
HERE=os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0,HERE)
from plan import PHASES, EPICS, TASKS, TESTS
OUT=os.path.dirname(HERE)  # docs/
reqs=collections.OrderedDict()
for ln in open(os.path.join(HERE,'requirements.txt'),encoding='utf8'):
    ln=ln.strip()
    if not ln: continue
    p=[x.strip() for x in ln.split(' | ')]
    assert len(p)==7,(len(p),ln[:60])
    rid,desc,why,pri,deps,ac,ph=p
    reqs[rid]=dict(desc=desc,why=why,pri=pri,deps=deps,ac=ac,phase=int(ph))
tasks=collections.OrderedDict()
for ln in TASKS.strip().splitlines():
    ln=ln.replace(' | | ',' | - | ')
    t,ep,desc,rs,eff=[x.strip() for x in ln.split(' | ')]
    rs='' if rs=='-' else rs
    lo,hi=[float(x) for x in eff.split('-')]
    tasks[t]=dict(ep=ep,desc=desc,reqs=[r.strip() for r in rs.split(',') if r.strip()],lo=lo,hi=hi)
tests=collections.OrderedDict()
for ln in TESTS.strip().splitlines():
    t,ep,desc,rs=[x.strip() for x in ln.split(' | ')]
    tests[t]=dict(ep=ep,desc=desc,reqs=[r.strip() for r in rs.split(',') if r.strip()])
# validation
errs=[]
for t,d in tasks.items():
    assert d['ep'] in EPICS,(t,d['ep'])
    for r in d['reqs']:
        if r not in reqs: errs.append(f'task {t} unknown req {r}')
for t,d in tests.items():
    assert d['ep'] in EPICS,(t,d['ep'])
    for r in d['reqs']:
        if r not in reqs: errs.append(f'test {t} unknown req {r}')
rt=collections.defaultdict(list); rc=collections.defaultdict(list)
for t,d in tasks.items():
    for r in d['reqs']: rt[r].append(t)
for t,d in tests.items():
    for r in d['reqs']: rc[r].append(t)
for r in reqs:
    if not rt[r]: errs.append(f'{r} has no task')
    if not rc[r]: errs.append(f'{r} has no test')
    eps={tasks[t]['ep'] for t in rt[r]}
    phs={EPICS[e][0] for e in eps}
    if reqs[r]['phase'] not in phs and phs: errs.append(f"{r} phase {reqs[r]['phase']} vs task phases {sorted(phs)}")
# requirement dependency references
for r,d in reqs.items():
    for dep in re.findall(r'[A-Z]+-\d{3}',d['deps']):
        if dep not in reqs: errs.append(f'{r} dep {dep} unknown')
print('\n'.join(errs) or 'VALID'); 
if errs and '--force' not in sys.argv: sys.exit(1)

PRI={'P0':'Required for launch','P1':'Important for initial product completeness','P2':'Useful enhancement','P3':'Future consideration'}
MOD=[('AUTH','Authentication and authorization'),('PLAT','Platform'),('WEB','Website management and CMS'),('RENT','Rental operations'),('FIN','Finance OS'),('MKT','Marketing analytics'),('DASH','Integrated dashboard'),('INT','Integrations'),('NFR','Non-functional'),('SEC','Security')]
def esc(s): return s.replace('|','\\|')
# Documentation generator: run `python3 -I docs/tools/gen.py` after editing requirements.txt or plan.py.
# --- SCOPE_AND_REQUIREMENTS
cnt=collections.Counter(d['pri'] for d in reqs.values())
o=[]
o.append('# Scope and Requirements Register\n')
o.append('> **Authoritative definition of every functional and non-functional requirement.** The [PRD](PRD.md) is the single source of truth for product intent, rules and workflows; this register is its itemized catalogue. Other documents link here and must not restate requirements. Generated from one data source together with the [traceability matrix](../tracking/REQUIREMENT_TRACEABILITY.md) so IDs, phases and priorities stay consistent.\n')
o.append('## Priority framework\n')
o.append('| Priority | Meaning | Count |\n|---|---|---|')
for k,v in PRI.items(): o.append(f'| {k} | {v} | {cnt[k]} |')
o.append(f'\nTotal requirements: **{len(reqs)}**. A "phase" is the roadmap phase in which the requirement is delivered ([roadmap](../roadmap/DEVELOPMENT_ROADMAP.md)). "Dependencies" may name other requirements or open decisions ([D-xx](../tracking/OPEN_QUESTIONS.md)).\n')
o.append('## Requirement ID scheme\n')
o.append('`AUTH` authentication and authorization, `PLAT` platform, `WEB` website and CMS, `RENT` rental operations (including pricing), `FIN` finance, `MKT` marketing analytics, `DASH` integrated dashboard, `INT` integrations, `NFR` non-functional, `SEC` security. Numbers are never reused.\n')
o.append('## Scope boundaries inherited from product decisions\n')
o.append('- Garasi Perkasa is a separate application, repository, Netlify site and Supabase project from Perkasa Motors Trading; separate admin authentication is accepted for MVP.\n- Each physical vehicle is an individual record. A booking request never blocks availability. Holds and confirmed bookings do.\n- Not built in this product: marketplace, customer accounts, payment gateway, full AI chatbot, mobile app, shared finance with Perkasa Motors.\n')
for pre,name in MOD:
    items=[(r,d) for r,d in reqs.items() if r.startswith(pre+'-')]
    if not items: continue
    o.append(f'## {name} ({pre})\n')
    o.append('| ID | Requirement | Business rationale | Pri | Dependencies | Acceptance criteria | Phase |\n|---|---|---|---|---|---|---|')
    for r,d in items:
        o.append(f"| **{r}** | {esc(d['desc'])} | {esc(d['why'])} | {d['pri']} | {esc(d['deps'])} | {esc(d['ac'])} | {d['phase']} |")
    o.append('')
open(f'{OUT}/product/SCOPE_AND_REQUIREMENTS.md','w',encoding='utf8').write('\n'.join(o))
# --- TRACEABILITY
o=['# Requirement Traceability Matrix\n',
'> Chain: **PRD requirement → Epic → Task → Test case → Release milestone.** Generated from the same data as the [requirements register](../product/SCOPE_AND_REQUIREMENTS.md) and the [phase plans](../roadmap/DEVELOPMENT_ROADMAP.md); a validation step fails the build of these documents if any requirement lacks a task or a test, or if a task or test cites an unknown requirement.\n',
'Milestones: ' + ', '.join(f"**{v['ms']}** = Phase {k} ({v['name']})" for k,v in PHASES.items()) + '.\n',
'| Requirement | Pri | Epic(s) | Tasks | Tests | Milestone |\n|---|---|---|---|---|---|']
for r,d in reqs.items():
    eps=sorted({tasks[t]['ep'] for t in rt[r]})
    o.append(f"| {r} | {d['pri']} | {', '.join(eps)} | {', '.join(rt[r])} | {', '.join(rc[r])} | {PHASES[d['phase']]['ms']} |")
o.append('\n## Coverage check\n')
o.append(f"- Requirements: {len(reqs)}; with at least one task: {sum(1 for r in reqs if rt[r])}; with at least one test: {sum(1 for r in reqs if rc[r])}.")
o.append(f"- Tasks: {len(tasks)}; tests: {len(tests)}; epics: {len(EPICS)}.")
o.append('- Tasks without requirement IDs are governance, QA or launch tasks (Phases 0, 7). They are tracked in their phase files.')
open(f'{OUT}/tracking/REQUIREMENT_TRACEABILITY.md','w',encoding='utf8').write('\n'.join(o)+'\n')
# --- PHASE FILES
def fmt(x): return ('%g'%x)
summ={}
for ph,meta in PHASES.items():
    eps=[e for e,v in EPICS.items() if v[0]==ph]
    o=[f"# Phase {ph} — {meta['name']}\n",
    f"Milestone **{meta['ms']}**. Part of the [development roadmap](DEVELOPMENT_ROADMAP.md); requirements are defined in the [register](../product/SCOPE_AND_REQUIREMENTS.md) and are not restated here. Common Definition of Done: [ACCEPTANCE_CRITERIA](../product/ACCEPTANCE_CRITERIA.md#definition-of-done).\n",
    f"**Goal.** {meta['goal']}\n",f"**Deliverable.** {meta['deliverable']}\n",
    f"**Depends on.** {meta['deps']}\n",f"**Owner decisions required.** {meta['owner']}\n",
    f"**External dependencies.** {meta['external']}\n",f"**Technical uncertainties.** {meta['unc']}\n",
    '## Phase exit criteria\n']+[f'- {x}' for x in meta['exit']]+['']
    tl=th=0; rows=[]
    for e in eps:
        _,name,feats,stories,acs=EPICS[e]
        o.append(f'## {e} — {name}\n')
        o.append('**Features:** '+'; '.join(feats)+'.\n')
        o.append('**User stories**\n'); o+= [f'- {s}' for s in stories]+['']
        o.append('**Engineering tasks**\n'); o.append('| Task | Description | Requirements | Effort (days) |\n|---|---|---|---|')
        el=eh=0
        for t,d in tasks.items():
            if d['ep']!=e: continue
            o.append(f"| {t} | {esc(d['desc'])} | {', '.join(d['reqs']) or '—'} | {fmt(d['lo'])}–{fmt(d['hi'])} |")
            el+=d['lo']; eh+=d['hi']
        o.append(f'| | **Epic subtotal** | | **{fmt(el)}–{fmt(eh)}** |\n')
        o.append('**Epic acceptance criteria**\n'); o+=[f'- {a}' for a in acs]+['']
        ts=[(t,d) for t,d in tests.items() if d['ep']==e]
        if ts:
            o.append('**Test cases**\n'); o.append('| Test | Verifies | Requirements |\n|---|---|---|')
            for t,d in ts: o.append(f"| {t} | {esc(d['desc'])} | {', '.join(d['reqs'])} |")
            o.append('')
        rows.append((e,name,el,eh)); tl+=el; th+=eh
    o.append('## Effort summary\n'); o.append('| Epic | Name | Days |\n|---|---|---|')
    for e,n,l,h in rows: o.append(f'| {e} | {n} | {fmt(l)}–{fmt(h)} |')
    o.append(f'| | **Phase total** | **{fmt(tl)}–{fmt(th)}** |\n')
    o.append('Effort is estimated development effort only (see [estimation basis](DEVELOPMENT_ROADMAP.md#estimation-basis)). It excludes owner decision time, external approvals and waiting.\n')
    summ[ph]=(tl,th,len(eps))
    open(f"{OUT}/roadmap/{meta['slug']}.md",'w',encoding='utf8').write('\n'.join(o))
print({k:(fmt(v[0]),fmt(v[1])) for k,v in summ.items()})
print('P1-7 total',fmt(sum(v[0] for k,v in summ.items() if 1<=k<=7)),fmt(sum(v[1] for k,v in summ.items() if 1<=k<=7)))
print(cnt, len(reqs),len(tasks),len(tests),len(EPICS))
