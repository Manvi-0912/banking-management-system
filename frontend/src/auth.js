export function getRole() {
  const token = localStorage.getItem("token");
  if (!token) return null;
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).role;
  } catch {
    return null;
  }
}

export function isStaff() {
  const role = getRole();
  return role === "employee" || role === "admin";
}

export function isAdmin() {
  return getRole() === "admin";
}