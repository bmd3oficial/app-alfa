"use client";

import React from "react";
import { Button } from "@/components/ui/button";

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
}: PaginationProps) {
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const handlePrevious = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  const getPageNumbers = () => {
    const pageNumbers = [];
    const maxPagesToShow = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
    let endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);

    if (endPage - startPage + 1 < maxPagesToShow) {
      startPage = Math.max(1, endPage - maxPagesToShow + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i);
    }
    return pageNumbers;
  };

  if (totalPages <= 1) {
    return null;
  }

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  return (
    <div className="flex items-center p-4 border-t border-gray-200">
      <div className="text-sm text-gray-600 w-1/3">
        Mostrando {startItem} a {endItem} de um total de {totalItems}
      </div>
      <div className="flex-1 flex items-center justify-center gap-1">
        <Button
          onClick={handlePrevious}
          disabled={currentPage === 1}
          variant="outline"
          className="h-8 w-8 p-0 text-gray-600 border-gray-300"
        >
          &lt;
        </Button>
        {getPageNumbers().map((page) => (
          <Button
            key={page}
            onClick={() => onPageChange(page)}
            variant={currentPage === page ? "default" : "outline"}
            className={`h-8 w-8 p-0 ${
              currentPage === page
                ? "bg-gray-800 text-white"
                : "text-gray-600 border-gray-300"
            }`}
          >
            {page}
          </Button>
        ))}
        <Button
          onClick={handleNext}
          disabled={currentPage === totalPages}
          variant="outline"
          className="h-8 w-8 p-0 text-gray-600 border-gray-300"
        >
          &gt;
        </Button>
      </div>
      <div className="w-1/3"></div>
    </div>
  );
}
