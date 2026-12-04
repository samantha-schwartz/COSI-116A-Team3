/*
 * COSI 116A: Information Visualization
 * In-class programming: D3 map of U.S. state borders
 * Author: Dylan Cashman
 */


//finding where to put stuff in the html. css selector language. look for an svg tag, and look for something ith an id of states 
var svg = d3.select("svg#map"),
  mapContent = svg.select("#map-content"),
  svgStates = mapContent.select("#states"),
  svgBoundary = mapContent.select("#boundary"),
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
  d3.csv("data/boston_student_housing_summary_by_zip.csv"),
  d3.json("data/greater_boston_schools.geojson"),
  d3.json("data/nearby_zips.geojson"),
  d3.csv("data/boston_colleges_universities.csv", function (d) {
    return {
      name: d.name,
      address: d.address,
      city: d.city,
      latitude: +d.latitude,
      longitude: +d.longitude
    };
  })
]).then(function ([zips, rows, schools, nearby, colleges]) {

  // look up each ZIP's row by its ZIP code
  var byZip = {};
  rows.forEach(function (r) { byZip[r.zip_code] = r; });

  var selectedYear = window.selectedYear || 2024;
  var selectedCategory = window.selectedCategory || "families";
  var projection = d3.geoMercator()
    .fitSize([width, height], zips);
  var schoolsInZipCodes = schools.features.filter(function (school) {
    return zips.features.some(function (zip) {
      return d3.geoContains(zip, school.geometry.coordinates);
    });
  });
  var collegesInZipCodes = colleges
    .map(function (college) {
      return {
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [college.longitude, college.latitude]
        },
        properties: {
          name: college.name,
          address: college.address,
          town: college.city,
          type: "College or university"
        }
      };
    })
    .filter(function (college) {
      return zips.features.some(function (zip) {
        return d3.geoContains(zip, college.geometry.coordinates);
      });
    });

  var path = d3.geoPath()
    .projection(projection);

  var familyColor = d3.scaleSequential(t => d3.interpolateOranges(0.2 + 0.8 * t))
    .domain([0, 40]);
  var studentColor = d3.scaleSequential(t => d3.interpolateBlues(0.2 + 0.8 * t))
    .domain([0, d3.max(rows, function (r) {
      return d3.max(d3.range(2017, 2025), function (yr) { return +r["students_" + yr] || 0; });
    })]);

  // green for rent light = cheaper, dark = more expensive
  // same scale for every year so you can see rent go up over time
  var rentColor = d3.scaleSequential(t => d3.interpolateGreens(0.2 + 0.8 * t))
    .domain([1800, 4800]);

  function showDetails(d) {
    var row = byZip[d.properties.zip];
    if (row && window.showZipDetails) {
      window.showZipDetails({
        zip: d.properties.zip,
        neighborhood: row.neighborhood,
        students: +row.total_students,
        kids2015: +row.pct_with_children_2015,
        kids2024: +row.pct_with_children_2024,
        households2015: +row.est_households_with_children_2015,
        households2024: +row.est_households_with_children_2024,
        rent2015: +row.avg_rent_2015,
        rent2025: +row.avg_rent_2025, ...window.byYear(row)
      });
    }
  }

  function zipFill(row) {
    if (selectedCategory === "rent") {
      var rent = row["rent_" + selectedYear];
      return rent ? rentColor(+rent) : "#ddd"; // gray = no rent data that year
    }
    return selectedCategory === "families"
      ? familyColor(+row["pct_with_children_" + selectedYear])
      : (row["students_" + selectedYear] ? studentColor(+row["students_" + selectedYear]) : "#ddd");
  }

  function zipLabel(d) {
    var row = byZip[d.properties.zip];
    if (!row) return d.properties.zip;
    if (selectedCategory === "families") {
      return row.neighborhood + " (" + d.properties.zip + "): " +
        (+row["pct_with_children_" + selectedYear]).toFixed(1) +
        "% of homes with children in " + selectedYear;
    }
    if (selectedCategory === "rent") {
      var rent = row["rent_" + selectedYear];
      return row.neighborhood + " (" + d.properties.zip + "): " +
        (rent ? "$" + (+rent).toLocaleString() + " average rent in " + selectedYear
          : "no rent data for " + selectedYear);
    }
    var students = row["students_" + selectedYear];
    return row.neighborhood + " (" + d.properties.zip + "): " +
      (students ? (+students).toLocaleString() + " off-campus students (Fall " + selectedYear + ")"
        : "no student data for " + selectedYear);
  }
  // the legend title for the current category
  function legendTitle() {
    if (selectedCategory === "families") return "Homes with children, " + selectedYear + " (%)";
    if (selectedCategory === "rent") return "Average rent, " + selectedYear + " ($)";
    return "Off-campus students (Fall " + selectedYear + ")";
  }
  function updateZipColors() {
    svgStates.selectAll("path")
      .style("fill", function (d) {
        var row = byZip[d.properties.zip];
        return row ? zipFill(row) : "#ccc";
      })
      .select("title")
      .text(zipLabel);

    legend.select(".zip-legend-label")
      .text(legendTitle());


    // update the color bar to match the new colors
    updateColorBar();
  }

  window.updateHeatmapYear = function (year) {
    selectedYear = year;
    updateZipColors();
  };

  window.updateHeatmapCategory = function (category) {
    selectedCategory = category;
    updateZipColors();
  };

  // nearby areas that are not in our data, drawn  for context
  svgBoundary.selectAll("path")
    .data(nearby.features)
    .enter()
    .append("path")
    .attr("d", path)
    .style("fill", "#f4f4f4")
    .style("stroke", "#bbb")
    .style("stroke-width", 0.7);
  svgStates.selectAll("path")
    .data(zips.features)
    .enter()
    .append("path")
    .attr("d", path)
    .style("stroke", "white")
    .style("fill", function (d) {
      var row = byZip[d.properties.zip];
      return row ? zipFill(row) : "#ccc";
    })
    .style("cursor", "pointer")
    .on("mouseover.details", function (event, d) { showDetails(d); })
    .on("click", function (event, d) {
      showDetails(d);
      // this tells the bar chart which ZIP was clicked
      if (window.selectZipFromMap) window.selectZipFromMap(d.properties.zip, event.shiftKey);
    })
    .append("svg:title")
    .text(zipLabel);

  var schoolLayer = mapContent
    .append("g")
    .attr("class", "school-layer")
    .attr("aria-label", "Greater Boston public schools");
  var heatmap = d3.select("#heatmap");
  var schoolPopup = heatmap.append("div")
    .attr("id", "school-popup")
    .attr("role", "status")
    .attr("aria-live", "polite")
    .style("display", "none");
  var pinnedPoint = null;

  function positionSchoolPopup(event) {
    var bounds = heatmap.node().getBoundingClientRect();
    var popupNode = schoolPopup.node();
    var left = event.clientX - bounds.left + 12;
    var top = event.clientY - bounds.top + 12;
    left = Math.max(8, Math.min(left, bounds.width - popupNode.offsetWidth - 8));
    top = Math.max(8, Math.min(top, bounds.height - popupNode.offsetHeight - 8));
    schoolPopup.style("left", left + "px").style("top", top + "px");
  }

  function showMapPointPopup(event, point) {
    schoolPopup.selectAll("*").remove();
    schoolPopup.append("strong").text(point.properties.name);
    schoolPopup.append("div")
      .text([point.properties.address, point.properties.town].filter(Boolean).join(", "));
    if (point.properties.type) {
      schoolPopup.append("div").text(point.properties.type);
    }
    schoolPopup.style("display", "block");
    positionSchoolPopup(event);
  }

  function addPopupInteractions(points) {
    points
      .style("cursor", "pointer")
      .on("mouseover.popup", function (event, d) {
        if (!pinnedPoint) showMapPointPopup(event, d);
      })
      .on("mousemove.popup", function (event) {
        if (!pinnedPoint) positionSchoolPopup(event);
      })
      .on("mouseout.popup", function () {
        if (!pinnedPoint) schoolPopup.style("display", "none");
      })
      .on("focus.popup", function (event, d) {
        if (!pinnedPoint) {
          var bounds = this.getBoundingClientRect();
          showMapPointPopup({ clientX: bounds.left, clientY: bounds.top }, d);
        }
      })
      .on("blur.popup", function () {
        if (!pinnedPoint) schoolPopup.style("display", "none");
      })
      .on("click.details", function (event, d) {
        event.stopPropagation();
        pinnedPoint = d;
        showMapPointPopup(event, d);
      })
      .on("keydown.details", function (event, d) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          pinnedPoint = d;
          var bounds = this.getBoundingClientRect();
          showMapPointPopup({ clientX: bounds.left, clientY: bounds.top }, d);
        }
      });
  }

  var schoolPoints = schoolLayer.selectAll("circle")
    .data(schoolsInZipCodes)
    .join("circle")
    .attr("class", "school-point")
    .attr("cx", function (d) { return projection(d.geometry.coordinates)[0]; })
    .attr("cy", function (d) { return projection(d.geometry.coordinates)[1]; })
    .attr("r", 2.2)
    .attr("fill", "#5f625e")
    .attr("opacity", 0.7)
    .attr("stroke", "#fff")
    .attr("stroke-width", 0.45)
    .attr("tabindex", 0)
    .attr("aria-label", function (d) {
      return d.properties.name + ", " + d.properties.address + ", " + d.properties.town;
    });
  addPopupInteractions(schoolPoints);

  var collegeLayer = mapContent
    .append("g")
    .attr("class", "college-layer")
    .attr("aria-label", "Boston area colleges and universities");
  var collegePoints = collegeLayer.selectAll("circle")
    .data(collegesInZipCodes)
    .join("circle")
    .attr("class", "college-point")
    .attr("cx", function (d) { return projection(d.geometry.coordinates)[0]; })
    .attr("cy", function (d) { return projection(d.geometry.coordinates)[1]; })
    .attr("r", 3.2)
    .attr("fill", "#e6550d")
    .attr("opacity", 0.95)
    .attr("stroke", "#fff")
    .attr("stroke-width", 0.7)
    .attr("tabindex", 0)
    .attr("aria-label", function (d) {
      return [d.properties.name, d.properties.address, d.properties.town]
        .filter(Boolean)
        .join(", ");
    });
  addPopupInteractions(collegePoints);

  d3.select("svg#map").on("click.school-popup", function (event) {
    if (!event.target.classList.contains("school-point") &&
      !event.target.classList.contains("college-point")) {
      pinnedPoint = null;
      schoolPopup.style("display", "none");
    }
  });

  d3.select(document).on("keydown.school-popup", function (event) {
    if (event.key === "Escape") {
      pinnedPoint = null;
      schoolPopup.style("display", "none");
    }
  });

  var legend = svg
    .append("g")
    .attr("class", "school-legend")
    .attr("transform", "translate(14, 20)");

  legend.append("circle")
    .attr("r", 3)
    .attr("fill", "#5f625e")
    .attr("opacity", 0.8)
    .attr("stroke", "#fff")
    .attr("stroke-width", 0.45);

  legend.append("text")
    .attr("x", 9)
    .attr("y", 4)
    .attr("font-size", 12)
    .text("Public schools");

  legend.append("circle")
    .attr("cy", 16)
    .attr("r", 3)
    .attr("fill", "#e6550d")
    .attr("opacity", 0.95)
    .attr("stroke", "#fff")
    .attr("stroke-width", 0.7);

  legend.append("text")
    .attr("x", 9)
    .attr("y", 20)
    .attr("font-size", 12)
    .text("Colleges & universities");

  legend.append("text")
    .attr("class", "zip-legend-label")
    .attr("x", -6)
    .attr("y", 42)
    .attr("font-size", 11)
    .text(selectedCategory === "families"
      ? "Homes with children, " + selectedYear + " (%)"
      : "Off-campus students (Fall 2024)");

  // color bar for the legend: light = fewer, dark = more
  var gradient = svg.append("defs")
    .append("linearGradient")
    .attr("id", "zip-legend-gradient");

  legend.append("rect")
    .attr("x", -6)
    .attr("y", 49)
    .attr("width", 140)
    .attr("height", 10)
    .style("fill", "url(#zip-legend-gradient)")
    .style("stroke", "#999")
    .style("stroke-width", 0.5);

  // numbers under the left and right ends of the color bar
  var legendMin = legend.append("text")
    .attr("x", -6)
    .attr("y", 72)
    .attr("font-size", 10);

  var legendMax = legend.append("text")
    .attr("x", 134)
    .attr("y", 72)
    .attr("font-size", 10)
    .attr("text-anchor", "end");

  // fills the color bar with the colors of the current category
  function updateColorBar() {
    var scale = selectedCategory === "families" ? familyColor
      : selectedCategory === "rent" ? rentColor
        : studentColor;
    var lo = scale.domain()[0];
    var hi = scale.domain()[1];

    gradient.selectAll("stop")
      .data(d3.range(0, 1.01, 0.1))
      .join("stop")
      .attr("offset", function (t) { return (t * 100) + "%"; })
      .attr("stop-color", function (t) { return scale(lo + t * (hi - lo)); });
    if (selectedCategory === "rent") {
      legendMin.text("$" + d3.format(",")(lo));
      legendMax.text("$" + d3.format(",")(hi));
      return;
    }
    legendMin.text(selectedCategory === "families" ? "0%" : "0");
    legendMax.text(selectedCategory === "families" ? hi + "%" : d3.format(",")(hi));
  }
  updateZipColors();

  // creates a map group so that all of the elements of the map can be controlled at once. 
  const mapGroup = svg.select("#map-content");

  // use .zoom to create the zoom feature on the created mapgroup
  const zoom = d3.zoom()
    // 1 through 10 is the range of zooms that the user can use 
    .scaleExtent([1, 10])
    .on("zoom", (event) => {
      mapGroup.attr("transform", event.transform);
    });

  // call the created zoom feature for the map
  svg.call(zoom);

  // the reset button for the zoom, so that when the user clicks it the maps returns to normal zoom
  d3.select("#resetButton")
    .on("click", function () {
      svg.transition()
        .duration(750)
        .call(zoom.transform, d3.zoomIdentity);
    });
});