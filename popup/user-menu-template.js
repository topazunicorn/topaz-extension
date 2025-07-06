// HTML templates for user menu
const UserMenuTemplates = {
  // Template for authenticated user with profile data
  userProfile: (user, escapeHtml) => `
    <div class="user-profile">
      ${user.picture ? `<img src="${user.picture}" alt="Profile" class="profile-picture">` : ''}
      <div class="user-details">
        ${user.name ? `<div class="user-name">${escapeHtml(user.name)}</div>` : ''}
        ${user.email ? `<div class="user-email">${escapeHtml(user.email)}</div>` : ''}
        ${user.nickname ? `<div class="user-nickname">@${escapeHtml(user.nickname)}</div>` : ''}
      </div>
    </div>
  `,

  // Template for authenticated user without profile data
  userInfo: () => `
    <div class="user-info">
      <strong>Authenticated User</strong>
    </div>
  `,

  // Complete menu template
  menuContainer: (userInfoHTML) => `
    <div class="user-menu-content">
      ${userInfoHTML}
      <div class="menu-actions">
        <button id="logoutBtn" class="logout-button">Logout</button>
      </div>
    </div>
  `
}; 