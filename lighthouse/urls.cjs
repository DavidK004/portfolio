// Paths audited by Lighthouse CI. Each page spec appends its own path.
// `notFound` URLs return 404 and are audited without SEO (D-28, NF-06).
module.exports = {
  indexable: ["/", "/projects", "/projects/portfolio", "/about", "/contact"],
  notFound: ["/this-page-does-not-exist"],
};
