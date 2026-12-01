// Paths audited by Lighthouse CI. Each page spec appends its own path.
// not-found.md fills `notFound` and adds the SEO-exempt assertMatrix entry (D-28).
module.exports = {
  indexable: ["/", "/projects", "/projects/portfolio", "/about", "/contact"],
  notFound: [],
};
