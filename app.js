/**
 * Antigravity Skill Viewer — Client-side app
 * Parses skill_catalog.md at runtime so the dashboard auto-updates
 * whenever gen_catalog.py regenerates the catalog.
 */

// ── Configuration ──────────────────────────────────────────────
const CATALOG_PATH = 'skill_catalog.md'; // served alongside index.html

// Category icons mapping
const CATEGORY_ICONS = {
  'Core Skills (Always Available)': '⚡',
  'Business Growth & Sales': '📈',
  'Email Systems': '📧',
  'Engineering Specialist Roles': '👨‍💻',
  'Engineering Team Utilities': '🔧',
  'Engineering Tools': '🛠️',
  'C-Level & Executive Advisory': '🏛️',
  'Finance': '💰',
  'General / Other': '📦',
  'Marketing & CRO': '📣',
  'n8n Workflow Automation': '🔄',
  'Platform Automation': '🤖',
  'Product Management & Design': '🎨',
  'Project Management (Jira, Confluence, Scrum)': '📋',
  'Regulatory Affairs & Quality Management': '⚖️',
  'Scraping & Data Extraction': '🕷️',
  'Self-Improving Agent': '🧠',
  'SEO': '🔍',
  'Startup & Business Analysis': '🚀',
  'Playwright Testing Suite': '🎭',
  'WordPress': '🌐',
};

// Category accent colors
const CATEGORY_COLORS = {
  'Core Skills (Always Available)': 'var(--accent-amber)',
  'Business Growth & Sales': 'var(--accent-emerald)',
  'Email Systems': 'var(--accent-cyan)',
  'Engineering Specialist Roles': 'var(--accent-indigo)',
  'Engineering Team Utilities': 'var(--accent-indigo)',
  'Engineering Tools': 'var(--accent-indigo)',
  'C-Level & Executive Advisory': 'var(--accent-purple)',
  'Finance': 'var(--accent-amber)',
  'General / Other': 'var(--accent-violet)',
  'Marketing & CRO': 'var(--accent-pink)',
  'n8n Workflow Automation': 'var(--accent-cyan)',
  'Platform Automation': 'var(--accent-cyan)',
  'Product Management & Design': 'var(--accent-rose)',
  'Project Management (Jira, Confluence, Scrum)': 'var(--accent-emerald)',
  'Regulatory Affairs & Quality Management': 'var(--accent-amber)',
  'Scraping & Data Extraction': 'var(--accent-violet)',
  'Self-Improving Agent': 'var(--accent-purple)',
  'SEO': 'var(--accent-emerald)',
  'Startup & Business Analysis': 'var(--accent-rose)',
  'Playwright Testing Suite': 'var(--accent-pink)',
  'WordPress': 'var(--accent-cyan)',
};

// ── State ──────────────────────────────────────────────────────
let catalog = []; // { category, skills: [{ name, description }] }
let activeCategory = 'all';
let searchQuery = '';

// ── DOM refs ───────────────────────────────────────────────────
const searchInput = document.getElementById('search-input');
const categoryPills = document.getElementById('category-pills');
const skillsContainer = document.getElementById('skills-container');
const emptyState = document.getElementById('empty-state');
const emptyQuery = document.getElementById('empty-query');
const statsLine = document.getElementById('stats-line');
const modal = document.getElementById('skill-modal');
const modalTitle = document.getElementById('modal-title');
const modalDescription = document.getElementById('modal-description');
const modalBadge = document.getElementById('modal-badge');
const modalMeta = document.getElementById('modal-meta');
const modalClose = document.getElementById('modal-close');

// ── Parse Markdown ─────────────────────────────────────────────
function parseCatalog(md) {
  const sections = [];
  const lines = md.split('\n');
  let currentCategory = null;
  let currentSkills = [];

  for (const line of lines) {
    // Match category headers like: ## Category Name (N skills)
    const catMatch = line.match(/^## (.+?)\s*\((\d+)\s*skills?\)/);
    if (catMatch) {
      if (currentCategory) {
        sections.push({ category: currentCategory, skills: currentSkills });
      }
      currentCategory = catMatch[1].trim();
      currentSkills = [];
      continue;
    }

    // Match skill entries like: - **skill-name**: description...
    const skillMatch = line.match(/^- \*\*(.+?)\*\*:\s*(.*)/);
    if (skillMatch && currentCategory) {
      const name = skillMatch[1].trim();
      let desc = skillMatch[2].trim();
      if (desc === '_(no description)_') desc = 'Sem descrição disponível.';
      currentSkills.push({ name, description: desc });
    }
  }

  // Push last section
  if (currentCategory) {
    sections.push({ category: currentCategory, skills: currentSkills });
  }

  return sections;
}

// ── Get skill prefix type ──────────────────────────────────────
function getPrefix(name) {
  if (name.startsWith('00-')) return { label: 'CORE', cls: 'prefix-core' };
  if (name.startsWith('cs-')) return { label: 'CS', cls: 'prefix-cs' };
  if (name.startsWith('as-')) return { label: 'AS', cls: 'prefix-as' };
  if (name.startsWith('c_ads')) return { label: 'ADS', cls: 'prefix-c_ads' };
  return { label: 'OTHER', cls: 'prefix-other' };
}

// ── Highlight search matches ───────────────────────────────────
function highlight(text, query) {
  if (!query) return escapeHtml(text);
  const escaped = escapeHtml(text);
  const regex = new RegExp(`(${escapeRegex(query)})`, 'gi');
  return escaped.replace(regex, '<mark>$1</mark>');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ── Render Category Pills ──────────────────────────────────────
function renderPills() {
  const totalSkills = catalog.reduce((sum, s) => sum + s.skills.length, 0);

  let html = `<button class="pill ${activeCategory === 'all' ? 'active' : ''}" data-category="all">
    Todas<span class="pill-count">${totalSkills}</span>
  </button>`;

  for (const section of catalog) {
    const isActive = activeCategory === section.category;
    const icon = CATEGORY_ICONS[section.category] || '📦';
    html += `<button class="pill ${isActive ? 'active' : ''}" data-category="${escapeHtml(section.category)}">
      ${icon} ${escapeHtml(section.category)}<span class="pill-count">${section.skills.length}</span>
    </button>`;
  }

  categoryPills.innerHTML = html;

  // Attach click handlers
  categoryPills.querySelectorAll('.pill').forEach(pill => {
    pill.addEventListener('click', () => {
      activeCategory = pill.dataset.category;
      renderPills();
      renderSkills();
      // Scroll active pill into view
      pill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    });
  });
}

// ── Render Skills Grid ─────────────────────────────────────────
function renderSkills() {
  const q = searchQuery.toLowerCase().trim();
  let totalVisible = 0;
  let html = '';

  for (const section of catalog) {
    // Category filter
    if (activeCategory !== 'all' && activeCategory !== section.category) continue;

    // Filter skills by search
    const filtered = section.skills.filter(skill => {
      if (!q) return true;
      return skill.name.toLowerCase().includes(q) ||
             skill.description.toLowerCase().includes(q);
    });

    if (filtered.length === 0) continue;

    totalVisible += filtered.length;
    const icon = CATEGORY_ICONS[section.category] || '📦';
    const color = CATEGORY_COLORS[section.category] || 'var(--accent-violet)';

    html += `<section class="category-section" id="cat-${cssId(section.category)}">
      <div class="category-header">
        <div class="category-icon" style="background: ${color}15; color: ${color};">${icon}</div>
        <h2 class="category-title">${escapeHtml(section.category)}</h2>
        <span class="category-count">${filtered.length} skill${filtered.length !== 1 ? 's' : ''}</span>
      </div>
      <div class="skills-grid">`;

    for (const skill of filtered) {
      const prefix = getPrefix(skill.name);
      const desc = skill.description || 'Sem descrição disponível.';
      const truncDesc = desc.length > 200 ? desc.slice(0, 200) + '…' : desc;

      html += `<article class="skill-card" style="--card-accent: ${color};"
                 data-skill-name="${escapeHtml(skill.name)}"
                 data-skill-desc="${escapeHtml(desc)}"
                 data-skill-cat="${escapeHtml(section.category)}">
        <div class="skill-card-header">
          <span class="skill-name">${highlight(skill.name, q)}</span>
          <span class="skill-prefix ${prefix.cls}">${prefix.label}</span>
        </div>
        <p class="skill-description">${highlight(truncDesc, q)}</p>
      </article>`;
    }

    html += '</div></section>';
  }

  skillsContainer.innerHTML = html;

  // Show/hide empty state
  if (totalVisible === 0 && q) {
    emptyState.style.display = 'block';
    emptyQuery.textContent = q;
    skillsContainer.style.display = 'none';
  } else {
    emptyState.style.display = 'none';
    skillsContainer.style.display = 'block';
  }

  // Update stats
  const total = catalog.reduce((sum, s) => sum + s.skills.length, 0);
  if (q || activeCategory !== 'all') {
    statsLine.textContent = `Mostrando ${totalVisible} de ${total} skills • ${catalog.length} categorias`;
  } else {
    statsLine.textContent = `${total} skills instaladas • ${catalog.length} categorias`;
  }

  // Card click -> modal
  skillsContainer.querySelectorAll('.skill-card').forEach(card => {
    card.addEventListener('click', () => openModal(card));
  });
}

function cssId(str) {
  return str.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
}

// ── Modal ──────────────────────────────────────────────────────
function openModal(card) {
  const name = card.dataset.skillName;
  const desc = card.dataset.skillDesc;
  const cat = card.dataset.skillCat;
  const prefix = getPrefix(name);
  const icon = CATEGORY_ICONS[cat] || '📦';

  modalTitle.textContent = name;
  modalDescription.textContent = desc;
  modalBadge.innerHTML = `<span class="skill-prefix ${prefix.cls}">${prefix.label}</span>`;
  modalMeta.innerHTML = `
    <span class="meta-tag">${icon} ${cat}</span>
    <span class="meta-tag">Prefixo: ${prefix.label}</span>
  `;

  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modal.style.display = 'none';
  document.body.style.overflow = '';
}

modalClose.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

// ── Search ─────────────────────────────────────────────────────
let searchTimeout;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    searchQuery = searchInput.value;
    renderSkills();
  }, 150);
});

// Ctrl+K shortcut
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    searchInput.focus();
    searchInput.select();
  }
});

// ── Init ───────────────────────────────────────────────────────
async function init() {
  try {
    const res = await fetch(CATALOG_PATH);
    if (!res.ok) throw new Error(`Failed to load catalog: ${res.status}`);
    const md = await res.text();
    catalog = parseCatalog(md);
    renderPills();
    renderSkills();
  } catch (err) {
    console.error('Failed to load skill catalog:', err);
    statsLine.textContent = 'Erro ao carregar catálogo';
    skillsContainer.innerHTML = `
      <div class="empty-state">
        <p style="color: var(--accent-rose); font-weight: 600;">Erro ao carregar o catálogo</p>
        <p style="margin-top: 8px; font-size: 0.85rem;">
          Certifique-se de que <code>skill_catalog.md</code> está no mesmo diretório que <code>index.html</code> 
          e que está servindo via HTTP (não file://).
        </p>
        <p style="margin-top: 16px; font-size: 0.8rem; color: var(--text-tertiary);">
          Execute: <code>npx serve .</code> ou <code>python -m http.server</code>
        </p>
      </div>
    `;
  }
}

init();
