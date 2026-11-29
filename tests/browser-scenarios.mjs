export async function runScenarios({evaluate, cdp, reload}) {
  const check = async (name, expression) => {
    if (!await evaluate(expression)) throw new Error(name);
    console.log("PASS " + name);
  };
  await evaluate(`window.qa={get:id=>document.getElementById(id),change(id,value){let c=this.get(id);c.value=value;c.dispatchEvent(new Event('change',{bubbles:true}));},rows:()=>document.querySelectorAll('#municipality-table tbody tr').length,points:()=>document.querySelectorAll('.scatter-mark:not(.is-filtered)').length};`);
  await check('election measures use SNS and SL labels', `(() => {
    const text = document.body.textContent;
    const options = [...qa.get('map-color').options].map(option => option.textContent);
    return document.querySelector('.page-intro').textContent.includes('Liste 1 (SNS) i Liste 3 (SL)')
      && !options.some(option => /Lista[13]/.test(option)) && options.includes('Udio SNS (%)')
      && options.includes('Glasovi SNS') && options.includes('Glasovi SL')
      && text.includes('SL - SNS');
  })()`);
  await check('site notes show license and contact', `(() => {
    const notes = document.querySelector('footer.notes details');
    notes.open = true;
    const license = notes.querySelector('#notes-license-heading + p a');
    const contact = notes.querySelector('a[href="mailto:milan.grahovac@codis.tech"]');
    const visible = license?.href.endsWith('/LICENSE') && !!contact
      && getComputedStyle(license).display !== 'none';
    notes.open = false;
    return visible;
  })()`);
  await check('initial chart settings match the chosen defaults', `(() => {
    const expected = {'map-color':'differencePer1000','map-texture':'votersAttended',
      'scatter-x':'developmentGroup2014','scatter-y':'differencePer1000',
      'scatter-size':'higherEducationShare','scatter-color':'region',
      'region-box-y':'differencePer1000','region-box-size':'averageNetWage2025'};
    return Object.entries(expected).every(([id,value]) => qa.get(id).value === value);
  })()`);
  await check('regional heading keeps its maximum legend height', `(() => {
    const header = document.querySelector('.region-bars-panel > .panel-header');
    const legend = document.getElementById('region-box-size-legend');
    const height = header.getBoundingClientRect().height;
    const stable = ['population', 'votes', 'age75PlusShare', 'stations', 'averageNetWage2025'].every(key => {
      qa.change('region-box-size', key);
      const headerRect = header.getBoundingClientRect();
      const legendRect = legend.getBoundingClientRect();
      return Math.abs(headerRect.height - height) < .5 && legendRect.bottom <= headerRect.bottom;
    });
    return stable;
  })()`);
  await check('XY omits the Y median line', `(() => {
    const svg = document.querySelector('.scatter-plot');
    if (svg.querySelector('.scatter-average') || qa.get('scatter-description').textContent.includes('Horizontalna referentna linija')) return false;
    qa.change('scatter-x', 'differencePer1000');
    const lines = [...svg.querySelectorAll('.scatter-average')];
    const xMedianOnly = lines.length === 1 && lines[0].getAttribute('x1') === lines[0].getAttribute('x2');
    qa.change('scatter-x', 'developmentGroup2014');
    return xMedianOnly;
  })()`);
  await check('XY Y box tooltip shows statistics in table rows', `(() => {
    const hit = document.querySelector('.scatter-box-hit');
    const rect = hit.getBoundingClientRect();
    hit.dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerType: 'mouse',
      clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2}));
    const tip = document.getElementById('scatter-box-tooltip');
    const rows = [...tip.querySelectorAll('tbody tr')];
    const correct = !tip.hidden && rows.length >= 9
      && rows.map(row => row.querySelector('th')?.textContent).join('|').includes('Q1|Medijana|Prosjek|Q3')
      && rows.every(row => row.querySelector('td')?.textContent)
      && !document.querySelector('.scatter-box title');
    document.querySelector('.scatter-plot').dispatchEvent(new PointerEvent('pointerleave'));
    return correct && tip.hidden;
  })()`);
  await check('map difference classes are symmetric around zero', `(() => {
    const model = window.createElectionDataModel(window);
    const entries = [...model.byId.values()].filter(entry => Number.isFinite(entry.differencePer1000)
      && document.getElementById(entry.id));
    const legend = document.querySelector('.map-numeric-legend').textContent;
    return entries.some(entry => entry.differencePer1000 > -50 && entry.differencePer1000 < 0)
      && entries.every(entry => document.getElementById(entry.id).classList.contains(
        'v' + (entry.differencePer1000 < -50 ? 0 : entry.differencePer1000 < 0 ? 1 : entry.differencePer1000 < 50 ? 2 : 3)))
      && ['< -50', '-50 - 0', '0 - +50', '≥ +50'].every(label => legend.includes(label));
  })()`);
  await check('all map and XY color choices share four classes and row filters include the fourth column', `(() => {
    const model = window.createElectionDataModel(window);
    const keys = [...qa.get('map-color').options].map(option => option.value);
    const correct = keys.every(key => {
      qa.change('map-color', key); qa.change('scatter-color', key);
      const table = document.querySelector(key === 'developmentGroup2014' ? '.map-development-legend' : '.map-numeric-legend');
      const labels = [...table.querySelectorAll('thead th')].slice(1).map(cell => cell.textContent);
      const legend = [...document.querySelectorAll('.scatter-regions li')].slice(1);
      if (labels.length !== 4 || table.querySelectorAll('tbody td').length !== 12
        || labels.join('|') !== legend.map(item => item.textContent).join('|')) return false;
      const sameColors = model.data.filter(entry => Number.isFinite(entry[key])).every(entry => {
        const unit = qa.get(entry.id);
        const dot = document.querySelector('.scatter-mark[data-unit-id="' + entry.id + '"]');
        return getComputedStyle(unit).fill === getComputedStyle(dot).fill;
      });
      const row = table.querySelector('tbody th'); row.click();
      const allFourSelected = table.querySelectorAll('tbody tr:first-child td[aria-pressed="true"]').length === 4;
      table.querySelector('.map-legend-clear').click();
      return sameColors && allFourSelected;
    });
    qa.change('map-color', 'differencePer1000'); qa.change('scatter-color', 'region');
    return correct;
  })()`);
  await check('thousands unit starts a new line in map row legend', `(() => {
    const label = document.querySelector('.map-panel .map-legend-label');
    const keys = ['votersAttended', 'population', 'voteDifference'];
    const correct = keys.every(key => {
      qa.change('map-texture', key);
      return label.textContent.endsWith('\\n(hilj.)');
    });
    qa.change('map-texture', 'votersAttended');
    return correct;
  })()`);
  // Use measures available for all units in the general interaction checks below.
  await evaluate(`qa.change('scatter-x','turnout'); qa.change('scatter-size','registeredVoters'); qa.change('region-box-size','registeredVoters')`);
  await check('185 rows and points',`qa.rows()===185 && qa.points()===185`);
  await check('summary is hidden when there is no room', `getComputedStyle(qa.get('selection-summary')).display === 'none'`);
  await cdp('Emulation.setDeviceMetricsOverride', {width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false});
  await check('summary fits beside the charts and matches table totals', `(() => {
    const panel = qa.get('selection-summary');
    const rect = panel.getBoundingClientRect();
    const chart = document.querySelector('.scatter-panel').getBoundingClientRect();
    const total = qa.get('municipality-table').tFoot.rows[0];
    const headings = [...qa.get('municipality-table').tHead.rows[0].cells];
    const index = headings.findIndex(cell => cell.textContent.includes('Glasovi SL'));
    return getComputedStyle(panel).display !== 'none' && rect.left >= chart.right
      && rect.right <= document.documentElement.clientWidth && rect.bottom <= innerHeight
      && panel.querySelector('[data-metric="listVotes"] td').textContent === total.cells[index].textContent;
  })()`);
  await check('sidebar measure tooltip stays above its label and allows source links', `(async () => {
    const heading = qa.get('selection-summary').querySelector('th[data-metric="age75PlusShare"]');
    const label = heading.querySelector('.selection-summary-label');
    const popup = qa.get('selection-summary-help');
    heading.dispatchEvent(new MouseEvent('mouseover', {bubbles: true}));
    if (popup.matches(':popover-open')) return false;
    label.dispatchEvent(new MouseEvent('mouseover', {bubbles: true}));
    const labelRect = label.getBoundingClientRect();
    const popupRect = popup.getBoundingClientRect();
    const correct = popup.matches(':popover-open')
      && popup.textContent.includes('prema Popisu 2022')
      && popup.querySelector('a')?.href.includes('G202413051.pdf')
      && label.getAttribute('aria-describedby') === popup.id
      && popupRect.bottom < labelRect.top;
    label.dispatchEvent(new FocusEvent('focusin', {bubbles: true}));
    const keyboard = popup.matches(':popover-open');
    label.dispatchEvent(new MouseEvent('mouseout', {bubbles: true, relatedTarget: popup}));
    await new Promise(resolve => setTimeout(resolve, 250));
    const stillOpen = popup.matches(':popover-open');
    popup.dispatchEvent(new MouseEvent('mouseenter'));
    await new Promise(resolve => setTimeout(resolve, 350));
    const linkReachable = popup.matches(':popover-open') && !!popup.querySelector('a');
    popup.dispatchEvent(new MouseEvent('mouseleave'));
    await new Promise(resolve => setTimeout(resolve, 550));
    return correct && keyboard && stillOpen && linkReachable && !popup.matches(':popover-open');
  })()`);
  await check('demographic totals appear in the sidebar and regional statistics', `(() => {
    const rows = window.createElectionDataModel(window).tableData;
    const aggregate = window.electionCalculations.aggregateEntries;
    const format = value => new Intl.NumberFormat('sr-Latn-RS', {maximumFractionDigits: 1}).format(value) + '%';
    const all = aggregate(rows), belgrade = aggregate(rows.filter(row => row.region === 'RS11'));
    const ages = ['age0_14Share', 'youthShare', 'age30_44Share', 'age45_59Share', 'age60_74Share', 'age75PlusShare'];
    const largest = Math.max(...ages.map(key => all[key]));
    for (const key of [...ages, 'higherEducationShare']) {
      const sidebar = qa.get('selection-summary').querySelector('[data-metric="' + key + '"] td');
      if (sidebar?.textContent !== format(all[key])) return false;
      const bar = sidebar.querySelector('.selection-summary-age-bar');
      if (ages.includes(key) && (!bar || Math.abs(parseFloat(bar.style.width) - 100 * all[key] / largest) > .01)) return false;
      if (key === 'higherEducationShare' && (!bar?.classList.contains('education-bar')
        || Math.abs(parseFloat(bar.style.width) - all[key]) > .01)) return false;
      qa.change('region-box-y', key);
      const regionTotal = document.querySelector('.region-bars-column[data-region="RS11"] .region-box-total');
      if (regionTotal?.textContent !== format(belgrade[key])) return false;
    }
    qa.change('region-box-y', 'differencePer1000');
    return true;
  })()`);
  await check('summary follows clicked municipality and keeps it during hover', `(() => {
    const model = window.createElectionDataModel(window);
    const dots = [...document.querySelectorAll('.scatter-mark:not(.is-filtered)')]
      .filter(dot => Number.isFinite(model.byId.get(dot.dataset.unitId)?.age75PlusShare)).slice(0, 2);
    const entry = model.byId.get(dots[0].dataset.unitId);
    dots[0].dispatchEvent(new MouseEvent('click', {bubbles: true}));
    const panel = qa.get('selection-summary');
    const expected = new Intl.NumberFormat('sr-Latn-RS', {maximumFractionDigits: 0}).format(entry.listVotes);
    dots[1].dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerType: 'mouse'}));
    const correct = panel.querySelector('.selection-summary-scope').textContent === entry.name
      && panel.querySelector('[data-metric="listVotes"] td').textContent === expected;
    const ages = ['age0_14Share', 'youthShare', 'age30_44Share', 'age45_59Share', 'age60_74Share', 'age75PlusShare'];
    const largest = Math.max(...ages.map(key => entry[key]));
    const ageBar = panel.querySelector('[data-metric="age75PlusShare"] .selection-summary-age-bar');
    const barCorrect = Math.abs(parseFloat(ageBar.style.width) - 100 * entry.age75PlusShare / largest) < .01;
    const svg = document.querySelector('.scatter-plot');
    svg.dispatchEvent(new PointerEvent('pointerleave'));
    svg.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    return correct && barCorrect && panel.querySelector('.selection-summary-scope').textContent.includes('185');
  })()`);
  await check('summary follows region selection and visible columns', `(() => {
    document.querySelector('.region-only').click();
    const panel = qa.get('selection-summary');
    const regional = panel.querySelector('.selection-summary-scope').textContent.includes('17');
    qa.get('select-all-regions').click();
    const popup = qa.get('column-visibility');
    popup.showPopover();
    const input = popup.querySelector('input[value="listVotes"]');
    input.checked = false; input.dispatchEvent(new Event('input', {bubbles: true}));
    popup.querySelector('.choice-filter-actions button').click();
    const hidden = !panel.querySelector('[data-metric="listVotes"]');
    popup.showPopover(); input.checked = true; input.dispatchEvent(new Event('input', {bubbles: true}));
    popup.querySelector('.choice-filter-actions button').click();
    return regional && hidden && !!panel.querySelector('[data-metric="listVotes"]');
  })()`);
  await cdp('Emulation.setDeviceMetricsOverride', {width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false});
  await check('regional wage X axis uses whole euros without thousands scaling', `(() => {
    qa.change('region-box-size', 'averageNetWage2025');
    const ticks = [...document.querySelectorAll('.region-box-x-axis .region-box-x-tick')]
      .map(tick => tick.textContent).filter(text => text && text !== 'Nema X podataka');
    const caption = document.querySelector('.region-bars-axis-footer').textContent;
    return caption.includes('EUR') && !caption.includes('hilj.') && ticks.length > 0
      && ticks.every(text => /^[0-9.]+$/.test(text))
      && ticks.some(text => Number(text.replaceAll('.', '')) >= 1000);
  })()`);
  await evaluate(`qa.change('region-box-size', 'registeredVoters')`);
  await check('XY axes follow hover and restore the clicked municipality', `(() => {
    const svg = document.querySelector('.scatter-plot');
    const dots = [...svg.querySelectorAll('.scatter-mark:not(.is-filtered)')].slice(0, 2);
    const model = window.createElectionDataModel(window);
    const names = dots.map(dot => model.byId.get(dot.dataset.unitId).name);
    const matches = name => ['x', 'y'].every(axis =>
      svg.querySelector('[data-axis="' + axis + '"] title')?.textContent.startsWith(name + ':'));
    const hover = dot => dot.dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerType: 'mouse'}));
    hover(dots[0]);
    if (!matches(names[0])) return false;
    svg.dispatchEvent(new PointerEvent('pointerleave'));
    if (svg.querySelector('[data-axis]')) return false;
    hover(dots[0]); dots[0].dispatchEvent(new MouseEvent('click', {bubbles: true}));
    hover(dots[1]);
    if (!matches(names[1])) return false;
    svg.dispatchEvent(new PointerEvent('pointerleave'));
    const retained = matches(names[0]);
    svg.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    return retained;
  })()`);
  await check('XY color legend follows hover, selection and color metric changes', `(() => {
    const svg = document.querySelector('.scatter-plot');
    const legend = document.querySelector('.scatter-regions');
    const original = qa.get('scatter-color').value;
    const active = () => [...legend.querySelectorAll('.is-selected')];
    const matches = (dot, attribute) => active().length === 1
      && active()[0].dataset[attribute] === dot.dataset[attribute]
      && active()[0].getAttribute('aria-current') === 'true'
      && getComputedStyle(active()[0], '::before').outlineStyle === 'solid';
    const hover = dot => dot.dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerType: 'mouse'}));
    const leave = () => svg.dispatchEvent(new PointerEvent('pointerleave'));
    const clear = () => svg.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    try {
      for (const [metric, attribute] of [['region', 'region'], ['snsShare', 'level'], ['developmentGroup2014', 'development']]) {
        qa.change('scatter-color', metric);
        const dots = [...svg.querySelectorAll('.scatter-mark:not(.is-filtered)')];
        const first = dots[0];
        const second = dots.find(dot => dot.dataset[attribute] !== first.dataset[attribute]);
        if (!second || active().length) return false;
        hover(first);
        if (!matches(first, attribute)) return false;
        leave();
        if (active().length) return false;
        first.dispatchEvent(new MouseEvent('click', {bubbles: true}));
        if (!matches(first, attribute)) return false;
        hover(second);
        if (!matches(second, attribute)) return false;
        leave();
        if (!matches(first, attribute)) return false;
        qa.change('scatter-color', 'registeredVoters');
        if (!matches(first, 'level')) return false;
        clear();
        if (active().length) return false;
      }
      return true;
    } finally {
      leave(); clear(); qa.change('scatter-color', original);
    }
  })()`);
  await check('regional axes follow hover and restore the clicked municipality', `(() => {
    const dots = [...document.querySelectorAll('.region-box-point')].slice(0, 2);
    const matches = dot => {
      const name = dot.getAttribute('aria-label').split('\\n')[0].split('. ')[0];
      return ['.region-box-x-marker[visibility="visible"]', '.region-box-selected-y[visibility="visible"]']
        .every(selector => document.querySelector(selector + ' title')?.textContent.startsWith(name + ':'));
    };
    const hover = dot => dot.dispatchEvent(new PointerEvent('pointerenter', {pointerType: 'mouse'}));
    const leave = dot => dot.dispatchEvent(new PointerEvent('pointerleave', {pointerType: 'mouse'}));
    hover(dots[0]);
    if (!matches(dots[0])) return false;
    leave(dots[0]);
    if (document.querySelector('.region-box-selected-y[visibility="visible"]')) return false;
    hover(dots[0]); dots[0].dispatchEvent(new MouseEvent('click', {bubbles: true})); leave(dots[0]);
    hover(dots[1]);
    if (!matches(dots[1])) return false;
    leave(dots[1]);
    const retained = matches(dots[0]);
    dots[0].closest('svg').dispatchEvent(new MouseEvent('click', {bubbles: true}));
    return retained;
  })()`);
  await check('wheel moves exactly one option', `(()=>{let c=qa.get('map-color');c.selectedIndex=2;let changes=0;const count=()=>changes++;c.addEventListener('change',count);c.dispatchEvent(new WheelEvent('wheel',{deltaY:100,bubbles:true,cancelable:true}));c.removeEventListener('change',count);return c.selectedIndex===3&&changes===1})()`);
  await check('Ctrl wheel leaves metric unchanged', `(()=>{let c=qa.get('map-color');const before=c.selectedIndex;const e=new WheelEvent('wheel',{deltaY:100,ctrlKey:true,bubbles:true,cancelable:true});c.dispatchEvent(e);return c.selectedIndex===before&&!e.defaultPrevented})()`);
  await check('wheel at boundary allows page scrolling', `(()=>{let c=qa.get('map-color');c.selectedIndex=c.options.length-1;const e=new WheelEvent('wheel',{deltaY:100,bubbles:true,cancelable:true});c.dispatchEvent(e);return c.selectedIndex===c.options.length-1&&!e.defaultPrevented})()`);
  await evaluate(`qa.change('map-color','differencePer1000')`);
  await check('readout box tooltip',`(()=>{let b=document.querySelector('.metric-mini-box');b.dispatchEvent(new Event('focus'));return !qa.get('metric-box-tooltip').hidden && qa.get('metric-box-tooltip').querySelectorAll('tbody tr').length===4})()`);
  await check('panel help opens and closes',`(()=>{let b=document.querySelector('.method-help-button');b.click();let p=document.getElementById(b.getAttribute('popovertarget'));let open=p.matches(':popover-open');p.querySelector('.panel-help-close').click();return open&&!p.matches(':popover-open')})()`);
  await check('independent regional selection',`(()=>{document.querySelector('.region-only').click();return qa.rows()===185&&qa.points()===17})()`);
  await check('visual to table link',`(()=>{qa.change('filter-link-mode','visual');return qa.rows()===17})()`);
  await check('map selects table and XY',`(()=>{let d=document.querySelector('.scatter-mark:not(.is-filtered)');qa.get(d.dataset.unitId).dispatchEvent(new MouseEvent('click',{bubbles:true}));return qa.rows()===1&&document.querySelector('.scatter-panel .readout-scope').textContent.includes(document.querySelector('#municipality-table tbody .row-name').textContent)})()`).catch(async e=>{console.log('Selection state:',await evaluate(`JSON.stringify({rows:qa.rows(),scope:document.querySelector('.scatter-panel .readout-scope').textContent})`));throw e;});
  await evaluate(`qa.change('filter-link-mode','none');qa.get('select-all-regions').click();qa.get('clear-table-filters').click();`);
  await check('table to visuals link',`(()=>{qa.change('filter-link-mode','table');document.querySelector('#municipality-table tbody input[type=checkbox]').click();return qa.points()===1})()`);
  await evaluate(`qa.get('clear-table-filters').click();qa.change('filter-link-mode','none');`);
  await check('XY range zoom',`(()=>{let c=qa.get('scatter-x-min');c.value=20;c.dispatchEvent(new Event('input',{bubbles:true}));return +c.value===20})()`);
  await check('XY selection preserves zoom', `(() => {
    const clip = document.querySelector('#scatter-plot-clip rect');
    const left = +clip.getAttribute('x'), right = left + +clip.getAttribute('width');
    const dot = [...document.querySelectorAll('.scatter-mark:not(.is-filtered)')]
      .find(dot => +dot.getAttribute('cx') > left && +dot.getAttribute('cx') < right);
    if (!dot) return false;
    dot.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    if (+qa.get('scatter-x-min').value !== 20) return false;
    qa.change('filter-link-mode', 'visual');
    dot.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    const preserved = +qa.get('scatter-x-min').value === 20;
    qa.change('filter-link-mode', 'none');
    return preserved;
  })()`);
  await check('XY follows a map selection without changing zoom', `(() => {
    const clip = document.querySelector('#scatter-plot-clip rect');
    const left = +clip.getAttribute('x'), right = left + +clip.getAttribute('width');
    const dot = [...document.querySelectorAll('.scatter-mark:not(.is-filtered)')]
      .find(dot => qa.get(dot.dataset.unitId) && +dot.getAttribute('cx') < left);
    if (!dot) return false;
    const before = +qa.get('scatter-x-max').value - +qa.get('scatter-x-min').value;
    qa.get(dot.dataset.unitId).dispatchEvent(new MouseEvent('click', {bubbles: true}));
    const after = +qa.get('scatter-x-max').value - +qa.get('scatter-x-min').value;
    const x = +dot.getAttribute('cx');
    return before === after && x >= left && x <= right;
  })()`);
  await check('XY metric resets zoom',`(()=>{qa.change('scatter-x','population');return +qa.get('scatter-x-min').value===0&&+qa.get('scatter-x-max').value===100})()`);
  await check('regional keyboard zoom and reset',`(()=>{let h=document.querySelector('[data-bound=end]');h.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));let zoom=h.getAttribute('aria-valuenow')==='99';document.querySelector('.region-box-reset-zoom').click();return zoom&&h.getAttribute('aria-valuenow')==='100'})()`);
  await check('legend filter',`(()=>{let cell=document.querySelector('.map-numeric-legend td[data-filter-kind=cell]');cell.click();return qa.points()<185})()`);
  await evaluate(`qa.change('map-color','averageNetWage2025');qa.change('region-box-y','turnout');qa.change('scatter-size','population');document.querySelector('.region-only').click();qa.change('filter-link-mode','visual');`);
  await check('intro can be collapsed and saved', `new Promise(resolve => {
    const details = qa.get('page-intro-details');
    details.addEventListener('toggle', () => resolve(!details.open), {once: true});
    details.querySelector('summary').click();
  })`);
  await reload();
  await check('preferences restore',`document.getElementById('map-color').value==='averageNetWage2025' && document.getElementById('region-box-y').value==='turnout' && document.getElementById('scatter-size').value==='population' && document.getElementById('filter-link-mode').value==='visual' && document.querySelectorAll('#municipality-table tbody tr').length===17 && !document.getElementById('page-intro-details').open`);
  await evaluate(`localStorage.clear()`); await reload();
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
  await check('mobile help within viewport',`(()=>{let b=document.querySelector('.method-help-button');b.click();let p=document.getElementById(b.getAttribute('popovertarget'));return new Promise(r=>requestAnimationFrame(()=>{let rect=p.getBoundingClientRect();r(rect.left>=0&&rect.right<=innerWidth&&rect.bottom<=innerHeight)}))})()`);
  await evaluate(`document.querySelectorAll(':popover-open').forEach(p => p.hidePopover())`);
  await check('all column tooltips fit the mobile viewport', `(() => {
    const viewport = document.documentElement;
    for (const trigger of document.querySelectorAll('[aria-describedby^="column-help-"]')) {
      trigger.scrollIntoView({block: 'center', inline: 'nearest'});
      trigger.dispatchEvent(new Event('focus'));
      const popup = document.getElementById(trigger.getAttribute('aria-describedby'));
      const rect = popup.getBoundingClientRect();
      if (!popup.matches(':popover-open') || rect.left < 8 || rect.right > viewport.clientWidth - 8
        || rect.top < 8 || rect.bottom > viewport.clientHeight - 8) throw new Error(JSON.stringify({id: popup.id, rect: rect.toJSON(), width: viewport.clientWidth, height: viewport.clientHeight}));
    }
    return true;
  })()`);
  await cdp('Emulation.setDeviceMetricsOverride', {width: 320, height: 480, deviceScaleFactor: 1, mobile: false});
  await check('open column tooltip follows viewport resize', `new Promise(resolve => requestAnimationFrame(() => {
    const rect = document.querySelector('.column-help-popover:popover-open').getBoundingClientRect();
    resolve(rect.left >= 8 && rect.right <= document.documentElement.clientWidth - 8
      && rect.top >= 8 && rect.bottom <= document.documentElement.clientHeight - 8);
  }))`);
  await check('column tooltip stays visible when table is scrolled', `new Promise(resolve => {
    window.scrollBy(0, 250);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const rect = document.querySelector('.column-help-popover:popover-open').getBoundingClientRect();
      resolve(rect.left >= 8 && rect.right <= document.documentElement.clientWidth - 8
        && rect.top >= 8 && rect.bottom <= document.documentElement.clientHeight - 8);
    }));
  })`);
}
