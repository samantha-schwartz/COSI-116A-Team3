// Immediately Invoked Function Expression to limit access to our
// variables and prevent conflicts with other scripts
((() => {

  window.selectedYear = 2015;
  window.selectedCategory = "families";

  // shorter names for the long neighborhood labels
  const shortNames = {
    "Fenway/Kenmore": "Fenway",
    "Longwood/Mission Hill/Fenway": "Longwood",
    "Upham's Corner & Columbia Point": "Upham's Corner"
  };

  window.showZipDetails = row => {
    const details = d3.select("#zip-details");
    const year = window.selectedYear || 2024;
    details.selectAll("*").remove();
    details.append("h2").text(`${row.neighborhood || row.name} (${row.zip})`);
    details.append("p")
      .text(`Off-campus students: ${d3.format(",")(row.students)}`);
    details.append("p")
      .text(`Homes with children (${year}): ${d3.format(".1f")(row["kids" + year])}% (${d3.format(",")(row["households" + year])} estimated households)`);


    // one line that shows the change from 2015 to 2024
    details.append("p")
      .style("font-weight", "bold")
      .text(`Change in number of homes with children from 2015 → 2024: ${d3.format(".1f")(row.kids2015)}% → ${d3.format(".1f")(row.kids2024)}%`);

    // shows the change in rent from 2015 to 2024
      if (row.rent2015 == ''){
      details.append("p")
        .text(`Rent change from 2015 -> 2025: 2015 average rent not found`);
      } else {
      details.append("p")
        .text(`Rent change from 2015 -> 2025: ${d3.format(",")(row.rent2015)} → ${d3.format(",")(row.rent2025)}`);
      }
  };

  // load the data, turning text into numbers as each row comes in
  d3.csv("data/boston_student_housing_summary_by_zip.csv", d => ({
    zip: d.zip_code,
    name: shortNames[d.neighborhood] || d.neighborhood,
    neighborhood: d.neighborhood,
    students: +d.total_students,
    kids2015: +d.pct_with_children_2015,
    kids2024: +d.pct_with_children_2024,
    households2015: +d.est_households_with_children_2015,
    households2024: +d.est_households_with_children_2024,
    rent2015: +d.avg_rent_2015,
    rent2025: +d.avg_rent_2025

  })).then(data => {

    let neighborhoodControl;

    // side-by-side bar chart
    const barChart = sideBySideBarChart()
      .onSelect(zips => {
        // this helps in outlining the selected ZIPs on the map and fade the others
        d3.selectAll("#states path")
          .style("stroke", d => zips.includes(d.properties.zip) ? "#000" : "white")
          .style("stroke-width", d => zips.includes(d.properties.zip) ? 3 : 1)
          .style("opacity", d => zips.length === 0 || zips.includes(d.properties.zip) ? 1 : 0.4)
          .filter(d => zips.includes(d.properties.zip))
          .raise();
        if (neighborhoodControl && zips.length > 0) {
          neighborhoodControl.selectZip(zips[zips.length - 1]);
        }
      });

    barChart("#bar-chart", data);

    // the Clear selection button unselects everything in the bar chart and map
    d3.select("#clear-selection").on("click", () => barChart.clearSelection());

    // this lets the map  select a ZIP in the bar chart
    window.selectZipFromMap = (zip, add) => barChart.toggleZip(zip, add);
    window.selectZipFromSlider = zip => barChart.setSelection([zip]);

    // neighborhood slider
    neighborhoodControl = neighborhoodSlider()("#neighborhood-slider", data);
    window.selectZipFromSlider(neighborhoodControl.getSelectedZip());

    window.selectYear = year => {
      window.selectedYear = year;
      barChart.updateYear(year);
      neighborhoodControl.updateYear();
      if (window.updateHeatmapYear) window.updateHeatmapYear(year);
    };

    // year buttons
    yearButtons()("#year-buttons");

  });

})());
