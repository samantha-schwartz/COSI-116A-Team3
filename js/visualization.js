// Immediately Invoked Function Expression to limit access to our
// variables and prevent conflicts with other scripts
((() => {

  // shorter names for the long neighborhood labels
  const shortNames = {
    "Fenway/Kenmore": "Fenway",
    "Longwood/Mission Hill/Fenway": "Longwood",
    "Upham's Corner & Columbia Point": "Upham's Corner"
  };

  window.showZipDetails = row => {
    const details = d3.select("#zip-details");
    details.selectAll("*").remove();
    details.append("h2").text(`${row.neighborhood || row.name} (${row.zip})`);
    details.append("p")
      .text(`Off-campus students: ${d3.format(",")(row.students)}`);
    details.append("p")
      .text(`Homes with children: ${d3.format(".1f")(row.kids2024)}% (${d3.format(",")(row.households2024)} estimated households)`);
  };

  // load the data, turning text into numbers as each row comes in
  d3.csv("data/boston_student_housing_summary_by_zip.csv", d => ({
    zip: d.zip_code,
    name: shortNames[d.neighborhood] || d.neighborhood,
    neighborhood: d.neighborhood,
    students: +d.total_students,
    kids2024: +d.pct_with_children_2024,
    households2024: +d.est_households_with_children_2024
  })).then(data => {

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
      });

    barChart("#bar-chart", data);

    // this lets the map  select a ZIP in the bar chart
    window.selectZipFromMap = (zip, add) => barChart.toggleZip(zip, add);

    // year slider 
    yearButtons()("#year-buttons");

    // neighborhood slider
    neighborhoodSlider()("#neighborhood-slider", data);

  });

})());
