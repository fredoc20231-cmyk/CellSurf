# Install upstream GPL-3 package separately (not vendored).
if (!requireNamespace("remotes", quietly=TRUE)) install.packages("remotes",repos="https://cloud.r-project.org")
if (!requireNamespace("BiocManager", quietly=TRUE)) install.packages("BiocManager",repos="https://cloud.r-project.org")
BiocManager::install(c("ComplexHeatmap","BiocGenerics","BiocNeighbors"),ask=FALSE,update=FALSE)
install.packages(c("jsonlite","digest"),repos="https://cloud.r-project.org")
remotes::install_github("jinworks/CellChat@75253cd0c9e68410e6e721a6d3a0419a1d7e358f",upgrade="never")
