function openTrial() {
  if (dialog.open) dialog.close();
  const view = location.hash;
  if (view === "#heroes") return render();
  launch(2071);
  act({id:0},21);
  effects = [];
  if (view === "#map") R.mode = "map";
  render();
}
openTrial();
