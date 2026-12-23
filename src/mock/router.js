export const routes = [];

const addRoute = (method, texte, handler) => {
  routes.push({
    method,
    pattern: new RegExp(`^${texte.replace(/:[a-zA-Z_]+/g, "([^/]+)")}$`),
    handler,
  });
};

export const post = (texte, handler) => addRoute("POST", texte, handler);

export const get = (texte, handler) => addRoute("GET", texte, handler);

export const put = (texte, handler) => addRoute("PUT", texte, handler);

export const patch = (texte, handler) => addRoute("PATCH", texte, handler);

export const del = (texte, handler) => addRoute("DELETE", texte, handler);
