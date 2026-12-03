export default (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
