/*
 * COSI 116A: Information Visualization
 * In-class programming: D3 map of U.S. state borders
 * Author: Dylan Cashman
 */

var svgStates = d3.select("svg #states"), //finding where to put stuff in the html. css selector language. look for an svg tag, and look for something ith an id of states 
  svgBoundary = d3.select("svg #boundary"),
  states = {},
  startYear = 1910,
  currentYear = startYear;


var width = 600,
  height = 500;

// This gives the map svg a size so the whole map shows
d3.select("svg#map").attr("viewBox", `0 0 ${width} ${height}`);

// loaded the Boston ZIP shapes and our data at the same time
Promise.all([
  d3.json("data/boston_zips.geojson"),
  d3.csv("data/boston_student_housing_summary_by_zip.csv")
]).then(function ([zips, rows]) {

  // look up each ZIP's row by its ZIP code
  var byZip = {};
  rows.forEach(function (r) { byZip[r.zip_code] = r; });

  //this helps in kind of looking up the map to fit our 20 ZIPs
  var projection = d3.geoMercator()
    .fitSize([width, height], zips);

  var path = d3.geoPath()
    .projection(projection);

  // lighter blue = fewer students, darker blue = more students
  var color = d3.scaleSequential(t => d3.interpolateBlues(0.2 + 0.8 * t))
    .domain([0, d3.max(rows, function (r) { return +r.total_students; })]);

  function showDetails(d) {
    var row = byZip[d.properties.zip];
    if (row && window.showZipDetails) {
      window.showZipDetails({
        zip: d.properties.zip,
        neighborhood: row.neighborhood,
        students: +row.total_students,
        kids2024: +row.pct_with_children_2024,
        households2024: +row.est_households_with_children_2024
      });
    }
  }

  svgStates.selectAll("path")
    .data(zips.features)
    .enter()
    .append("path")
    .attr("d", path)
    .style("stroke", "white")
    .style("fill", function (d, i) {
      var row = byZip[d.properties.zip];
      return row ? color(+row.total_students) : "#ccc";
    })
    .style("cursor", "pointer")
    .on("mouseover.details", function (event, d) { showDetails(d); })
    .on("click", function (event, d) {
      showDetails(d);
      // this tells the bar chart which ZIP was clicked
      if (window.selectZipFromMap) window.selectZipFromMap(d.properties.zip, event.shiftKey);
    })
    .append("svg:title")
    .text(function (d) {
      var row = byZip[d.properties.zip];
      return row ? row.neighborhood + " (" + d.properties.zip + "): " + (+row.total_students).toLocaleString() + " students" : d.properties.zip;
    });

});