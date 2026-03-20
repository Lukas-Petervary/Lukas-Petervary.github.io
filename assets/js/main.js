async function loadProjects() {
  try {
    const response = await fetch("../assets/projects.json");
    if (!response.ok)
      throw new Error(`HTTP error: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error("Failed to load projects:", error);
    return [];
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  const projectGrid = document.getElementById('project-grid');
  if ( projectGrid ) {
    const maxAttr = projectGrid.dataset.maxItems;
    const maxItems = maxAttr ? parseInt(maxAttr, 10) : null;
    const projects = await loadProjects();
    projects.forEach( (project, idx) => {
      if (maxItems && idx >= maxItems) return;

      const projectItem = document.createElement('div');
      projectItem.classList.add('project-item');

      projectItem.innerHTML = `
      <img src="${project.image}" alt="${project.title}" onerror="this.style.display='none';">
      <h3>${project.title}</h3>
      <p>${project.description}</p>
      <a href="${project.link}" target="_blank" rel="noopener noreferrer" class="btn">See More</a>
    `;

      projectGrid.appendChild(projectItem);
    });
  }

  // Theme toggle using CSS flag
  const root = document.documentElement;
  const userPref = localStorage.getItem('theme');

  // Initialize theme: default to system preference or saved user preference
  const defaultTheme = userPref || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  root.dataset.theme = defaultTheme;

  function toggleTheme() {
    const current = root.dataset.theme;
    const nextTheme = current === 'dark' ? 'light' : 'dark';
    root.dataset.theme = nextTheme;
    localStorage.setItem('theme', nextTheme);
  }

  // Theme toggle button
  const themeButton = document.createElement('button');
  themeButton.textContent = 'Toggle Theme';
  themeButton.classList.add('btn');
  themeButton.style.position = 'fixed';
  themeButton.style.bottom = '20px';
  themeButton.style.right = '20px';
  themeButton.addEventListener('click', toggleTheme);
  document.body.appendChild(themeButton);
});