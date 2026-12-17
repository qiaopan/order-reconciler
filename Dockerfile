# First run: dotnet publish src -c Release -o publish -p:UseAppHost=false
FROM mcr.microsoft.com/dotnet/aspnet:11.0
WORKDIR /srv
COPY publish .
COPY data data
RUN mkdir reports && chmod 777 reports
ENV PORT=8080
USER app
CMD ["dotnet", "Reconciler.dll"]
