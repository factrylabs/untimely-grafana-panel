# Changelog

### v1.0.0

 - Requires Grafana 11.6.0 or newer. Works in Grafana 12 and 13. Stay on v0.3.1 for Grafana 8 to 10.
 - Draw the panel with uPlot instead of flot, which Grafana 12 removed
 - Fix legend and tooltip colours shifting onto the wrong series when a query returns no data
 - Show - in the tooltip for a missing value instead of failing
 - Build with create-plugin instead of grafana-toolkit, and update dependencies to clear known vulnerabilities
 - Sign the plugin on release

### v0.3.1

 - Update toolkit to fix issue with missing tslib
 - Fix conflicting rules with eslint and prettier
 - Fix failing tests
 - Introduce provisioning to make easier to develop plugin
 - Introduce webpack live reload for provisioned dev env

### v0.3.0
Update dependencies and fix panel editor not displaying on Grafana > v8.3.3

### v0.2.0
Update dependencies and fix panel editor not displaying on Grafana > v7.3.0

### v0.1.0
Initial release
