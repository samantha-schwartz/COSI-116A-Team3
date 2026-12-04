// Immediately Invoked Function Expression to limit access to our
// variables and prevent conflicts with other scripts
((() => {

  window.selectedYear = 2017;
  window.selectedCategory = "families";

  // shorter names for the long neighborhood labels
  const shortNames = {
    "Fenway/Kenmore": "Fenway",
    "Longwood/Mission Hill/Fenway": "Longwood",
    "Upham's Corner & Columbia Point": "Upham's Corner"
  };

  window.showZipDetails = row => {
    window.lastDetailsRow = row; // remember it so the box can update when the year changes
    const details = d3.select("#zip-details");
    const year = window.selectedYear || 2024;
    details.selectAll("*").remove();
    details.append("h2").text(`${row.neighborhood || row.name} (${row.zip})`);
    const studentsThisYear = row["students" + year];
    details.append("p")
      .text(studentsThisYear == null
        ? `Off-campus students (${year}): no data`
        : `Off-campus students (${year}): ${d3.format(",")(studentsThisYear)}`);
    details.append("p")
      .text(`Homes with children (${year}): ${d3.format(".1f")(row["kids" + year])}% (${d3.format(",")(row["households" + year])} estimated households)`);


    // one line that shows the change from 2015 to 2024
    if (year > 2017) {
      details.append("p")
        .style("font-weight", "bold")
        .text(`Share of homes with children, 2017 → ${year}: ${d3.format(".1f")(row.kids2017)}% → ${d3.format(".1f")(row["kids" + year])}%`);
    }
    // rent for the selected year (Zillow), empty if Zillow didn't track this ZIP yet
    const rentThisYear = row["zillowRent" + year];
    details.append("p")
      .text(rentThisYear == null
        ? `Average rent (${year}): no data yet`
        : `Average rent (${year}): $${d3.format(",")(rentThisYear)}`);
  };

  // empty cells become null 
  window.byYear = d => {
    const num = v => (v === undefined || v === "") ? null : +v;
    const out = {};
    for (let y = 2015; y <= 2024; y++) {
      out["students" + y] = num(d["students_" + y]);
      out["kids" + y] = num(d["pct_with_children_" + y]);
      out["households" + y] = num(d["est_households_with_children_" + y]);
      out["zillowRent" + y] = num(d["rent_" + y]);
    }
    return out;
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
    rent2025: +d.avg_rent_2025,     // students, homes with kids and rent for every year 
    ...byYear(d)

  })).then(data => {

    let neighborhoodControl;

    // side-by-side bar chart
    const barChart = sideBySideBarChart()
      .height(700)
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
        // show the details for the last neighborhood picked
        const picked = data.find(d => d.zip === zips[zips.length - 1]);
        if (picked) window.showZipDetails(picked);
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
      // redraw the details box for the same neighborhood with the new year's numbers
      if (window.lastDetailsRow) window.showZipDetails(window.lastDetailsRow);
    };

    // year buttons
    yearButtons()("#year-buttons");

  });

})());
