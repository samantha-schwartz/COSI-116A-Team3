# Put any data files in this folder

Ideally your data is a CSV file.

*Do not commit personally identifying or confidential data!*
If you do so, it is a pain to remove it later and it may have already been crawled by other sources. But [here is how you do so](https://help.github.com/en/github/authenticating-to-github/removing-sensitive-data-from-a-repository).

## Greater Boston public schools

`greater_boston_schools.geojson` contains MassGIS public school locations in the approximate Greater Boston extent (-71.65 to -70.55 longitude, 42.0 to 42.75 latitude). It includes elementary, middle, secondary, other, and vocational public schools. The supplied NAD83 Massachusetts Mainland coordinates were converted to WGS84. The map displays only schools within its existing Boston ZIP polygons. Hover or focus a marker for its name and address; click it to pin the map popup.

## Boston area colleges and universities

`boston_colleges_universities.csv` is a reduced version of the user-provided campus dataset, containing institution names, addresses, cities, and WGS84 coordinates. The map displays campuses inside its Boston ZIP polygons as orange markers. Hover or focus a marker for its name and address; click it to pin the map popup.