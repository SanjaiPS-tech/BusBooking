const Route = require('../models/Route');

const getAllRoutes = async (req, res, next) => {
  try {
    const routes = await Route.find().sort({ createdAt: -1 });
    return res.json({ routes });
  } catch (error) {
    return next(error);
  }
};

const getCities = async (req, res, next) => {
  try {
    const routes = await Route.find({ isActive: true });
    const sources = [...new Set(routes.map((r) => r.source))].sort();
    const destinations = [...new Set(routes.map((r) => r.destination))].sort();
    const allCities = [...new Set([...sources, ...destinations])].sort();
    return res.json({ sources, destinations, allCities });
  } catch (error) {
    return next(error);
  }
};

const createRoute = async (req, res, next) => {
  try {
    const { routeName, source, destination, distanceKm, duration, stops, baseFare, isActive } = req.body;

    if (!source || !destination || !distanceKm || !duration || !baseFare) {
      return res.status(400).json({
        message: 'Source, destination, distance, duration, and base fare are required'
      });
    }

    const parsedStops = Array.isArray(stops)
      ? stops
      : typeof stops === 'string'
        ? stops.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

    const route = await Route.create({
      routeName: routeName ? routeName.trim() : `${source.trim()} - ${destination.trim()}`,
      source: source.trim(),
      destination: destination.trim(),
      distanceKm: Number(distanceKm),
      duration: duration.trim(),
      stops: parsedStops,
      baseFare: Number(baseFare),
      isActive: isActive !== undefined ? Boolean(isActive) : true
    });

    return res.status(201).json({ message: 'Route created successfully', route });
  } catch (error) {
    return next(error);
  }
};

const updateRoute = async (req, res, next) => {
  try {
    const route = await Route.findById(req.params.id);
    if (!route) {
      return res.status(404).json({ message: 'Route not found' });
    }

    const { routeName, source, destination, distanceKm, duration, stops, baseFare, isActive } = req.body;
    if (routeName !== undefined) route.routeName = routeName.trim();
    if (source !== undefined) route.source = source.trim();
    if (destination !== undefined) route.destination = destination.trim();
    if (distanceKm !== undefined) route.distanceKm = Number(distanceKm);
    if (duration !== undefined) route.duration = duration.trim();
    if (stops !== undefined) {
      route.stops = Array.isArray(stops)
        ? stops
        : stops.split(',').map((s) => s.trim()).filter(Boolean);
    }
    if (baseFare !== undefined) route.baseFare = Number(baseFare);
    if (isActive !== undefined) route.isActive = Boolean(isActive);

    await route.save();
    return res.json({ message: 'Route updated successfully', route });
  } catch (error) {
    return next(error);
  }
};

const deleteRoute = async (req, res, next) => {
  try {
    const route = await Route.findById(req.params.id);
    if (!route) {
      return res.status(404).json({ message: 'Route not found' });
    }
    await route.deleteOne();
    return res.json({ message: 'Route deleted successfully' });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllRoutes,
  getCities,
  createRoute,
  updateRoute,
  deleteRoute
};

